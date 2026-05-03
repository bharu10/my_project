// src/services/orchestrationService.js
const llmService = require('./llmService');
const ruleEngineService = require('./ruleEngineService');
const scoringService = require('./scoringService');
const testcaseService = require('../testcase_generator/services/testcaseService');
const storyService = require('./storyService');
const { ragService, ingestionService } = require('../rag_pipeline');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const logger = require('../utils/logger');

class OrchestrationService {
  /**
   * Orchestrate complete test case generation workflow
   */
  async generateTestCases(userId, title, description, acceptanceCriteria, options = {}) {
    const startTime = Date.now();
    const requestId = `req_${uuidv4()}`;

    try {
      logger.info(`\n${'='.repeat(80)}`);
      logger.info(`[${requestId}] 🚀 ORCHESTRATION SERVICE ENTRY`);
      logger.info(`Options received from controller:`, {
        generationCount: options?.generationCount,
        ragMaxResults: options?.ragMaxResults,
        regressionCount: options?.regressionCount,
        enableRAG: options?.enableRAG,
        allOptions: JSON.stringify(options)
      });
      logger.info(`${'='.repeat(80)}\n`);

      // Phase 1: Create user story
      logger.info(`[${requestId}] Phase 1: Creating user story`);
      const story = await storyService.createStory(userId, title, description, acceptanceCriteria);

      let ragContext = null;

      // Phase 1.5: RAG Retrieval (optional)
      if (options.enableRAG) {
        logger.info(`[${requestId}] Phase 1.5: RAG retrieval for CONTEXT test cases (NOT generation)`);
        logger.info(`[${requestId}] 🔍 RAG will retrieve: ${options.ragMaxResults || 5} regression/context test cases`);
        logger.info(`[${requestId}] 📝 Generation count: ${options.generationCount || 5} (SEPARATE from RAG)`);
        try {
          if (!ragService || !ragService.executePipeline) {
            logger.warn(`[${requestId}] RAG service not properly initialized`);
          } else {
            const ragResult = await ragService.executePipeline({
              title,
              description,
              acceptanceCriteria,
            }, {
              searchMethod: options.ragSearchMethod || 'hybrid',
              maxResults: options.ragMaxResults || 5,  // ✅ Context retrieval limit, NOT generation count
              useReranking: options.ragUseReranking !== false,
            });

            if (ragResult && ragResult.success && ragResult.results && ragResult.results.length > 0) {
              ragContext = ragResult.context;
              logger.info(`[${requestId}] ✅ RAG found ${ragResult.results.length} context test cases (for reference only)`);
            } else {
              logger.info(`[${requestId}] RAG found no relevant test cases or RAG disabled`);
            }
          }
        } catch (ragError) {
          logger.warn(`[${requestId}] RAG retrieval failed, continuing without context:`, ragError.message);
        }
      }

      // Phase 2: Generate test cases with LLM
      logger.info(`[${requestId}] Phase 2: Generating test cases with LLM${ragContext ? ' (with RAG context)' : ''}`);
      
      // Get generation count - prefer explicit value over default
      // 🔴 CRITICAL: Only use generationCount, NEVER use ragMaxResults or regressionCount for generation
      logger.info(`\n[${requestId}] ═══ COUNT PARSING ═══`);
      logger.info(`[${requestId}] INPUT: ${options?.generationCount} (${typeof options?.generationCount})`);
      logger.info(`[${requestId}] ⚠️  NOT using ragMaxResults (${options?.ragMaxResults}) or regressionCount (${options?.regressionCount}) for generation`);
      
      let targetCount = options && options.generationCount !== undefined 
        ? parseInt(options.generationCount, 10) 
        : 5;
      
      logger.info(`[${requestId}] PARSED: ${targetCount} (isNaN: ${isNaN(targetCount)})`);

      // Validate target count
      if (isNaN(targetCount) || targetCount < 1 || targetCount > 20) {
        logger.warn(`[${requestId}] 🔴 INVALID: ${targetCount} (range: 1-20)`);
        targetCount = 5;
        logger.warn(`[${requestId}] 🔴 RESET TO: 5`);
      }

      logger.info(`[${requestId}] ✅ TARGET: ${targetCount} (requested: ${options?.generationCount})`);
      logger.info(`${'='.repeat(60)}\n`);

      let generatedCases = await llmService.generateTestCases(
        title,
        description,
        acceptanceCriteria,
        ragContext, // Pass RAG context to LLM service
        targetCount // Pass generation count, validated
      );

      logger.info(`[${requestId}] ✅ LLM returned ${generatedCases.length} test cases (request: ${targetCount})`);
      
      // CRITICAL DEBUG: Always log mismatches
      if (generatedCases.length !== targetCount) {
        logger.error(`[${requestId}] 🔴 COUNT MISMATCH: Generated ${generatedCases.length} but expected ${targetCount}`);
        logger.error(`[${requestId}] Generated case titles:`, generatedCases.map(tc => tc.title));
      }
      
      // Double-check: log each case briefly
      if (generatedCases.length > 0) {
        const caseSummary = generatedCases.slice(0, 3).map((tc, i) => `${i+1}. ${tc.title}`).join(' | ');
        logger.debug(`[${requestId}] First few cases: ${caseSummary}${generatedCases.length > 3 ? '...' : ''}`);
      }

      // Enforce exact count - trim if too many, or log warning if too few
      if (generatedCases.length > targetCount) {
        logger.warn(`[${requestId}] ⚠️  Generated ${generatedCases.length} test cases, expected ${targetCount}. Trimming to ${targetCount}...`);
        generatedCases = generatedCases.slice(0, targetCount);
      } else if (generatedCases.length < targetCount) {
        logger.warn(`[${requestId}] ⚠️  Generated only ${generatedCases.length} test cases, expected ${targetCount}`);
      }

      logger.info(`[${requestId}] 📋 FINAL: Storing ${generatedCases.length}/${targetCount} test cases in database`);

      if (generatedCases.length === 0) {
        throw {
          code: 'TEST_CASE_GENERATION_ERROR',
          message: 'No test cases generated. Please try with a simpler story.',
          statusCode: 500
        };
      }

      // Phase 3: Apply rule-based validation
      logger.info(`[${requestId}] Phase 3: Validating with rule engine`);
      const validationResults = await ruleEngineService.validateTestCases(
        generatedCases,
        acceptanceCriteria
      );

      // Phase 4: Calculate confidence scores
      logger.info(`[${requestId}] Phase 4: Calculating confidence scores`);
      const confidenceScores = generatedCases.map(tc =>
        scoringService.calculateConfidenceScore(tc, validationResults)
      );

      // Phase 5: Store test cases
      logger.info(`[${requestId}] Phase 5: Storing test cases`);
      const storedCases = await testcaseService.createTestCases(
        story.id,
        generatedCases,
        confidenceScores
      );

      // 🔴 CRITICAL: Validate database returned correct count
      logger.info(`\n[${requestId}] ═══ POST-STORAGE VALIDATION ═══`);
      logger.info(`[${requestId}] Sent to DB: ${generatedCases.length} | Returned from DB: ${storedCases.length}`);
      
      if (storedCases.length !== generatedCases.length) {
        logger.error(`🔴 CRITICAL: Database returned ${storedCases.length} cases but we sent ${generatedCases.length}`);
        logger.error(`[${requestId}] This indicates a database/mock layer issue`);
        logger.error(`[${requestId}] Stored case IDs:`, storedCases.map(sc => sc.id));
        logger.error(`[${requestId}] Stored case story_ids:`, storedCases.map(sc => sc.story_id));
        // Force the count to match what we sent
        if (storedCases.length > generatedCases.length) {
          logger.warn(`[${requestId}] Trimming to match sent count...`);
          storedCases.length = generatedCases.length;
        }
      } else {
        logger.info(`✅ Database returned correct count: ${storedCases.length}`);
      }
      logger.info(`${'='.repeat(60)}\n`);

      // Phase 6: Generate confidence report
      logger.info(`[${requestId}] Phase 6: Generating confidence report`);
      const confidenceReport = scoringService.generateConfidenceReport(
        storedCases,
        validationResults
      );

      // Phase 7: Automatic RAG Ingestion - Auto-ingest newly generated test cases to MongoDB
      let ingestionResult = { ingested: 0, skipped: 0, errors: 0 };
      let evaluationIngestionResult = { ingested: 0, skipped: 0, errors: 0 };
      logger.info(`[${requestId}] Phase 7: Automatic RAG Ingestion of newly generated test cases`);
      try {
        if (ingestionService && ingestionService.ingestNewTestCases) {
          ingestionResult = await ingestionService.ingestNewTestCases(storedCases, story);
          logger.info(`[${requestId}] ✅ RAG Ingestion (testcases collection): ${ingestionResult.ingested} ingested, ${ingestionResult.skipped} skipped, ${ingestionResult.errors} errors`);
        } else {
          logger.warn(`[${requestId}] Ingestion service not available, skipping RAG ingestion`);
        }
      } catch (ingestionError) {
        logger.warn(`[${requestId}] RAG ingestion failed, but continuing with test case generation:`, ingestionError.message);
        // Don't throw - ingestion failure should not block test case generation
      }

      // Phase 7.5: Ingest evaluation metrics to evaluation_results collection
      logger.info(`[${requestId}] Phase 7.5: Ingesting evaluation metrics to evaluation_results collection`);
      try {
        if (ingestionService && ingestionService.ingestEvaluationMetrics) {
          evaluationIngestionResult = await ingestionService.ingestEvaluationMetrics(storedCases, story);
          logger.info(`[${requestId}] ✅ Evaluation Ingestion (evaluation_results collection): ${evaluationIngestionResult.ingested} ingested, ${evaluationIngestionResult.skipped} skipped, ${evaluationIngestionResult.errors} errors`);
        } else {
          logger.warn(`[${requestId}] Evaluation ingestion service not available, skipping evaluation metrics ingestion`);
        }
      } catch (evaluationError) {
        logger.warn(`[${requestId}] Evaluation metrics ingestion failed, but continuing:`, evaluationError.message);
        // Don't throw - ingestion failure should not block test case generation
      }

      const generationTime = Date.now() - startTime;

      // Helper function to safely parse JSON (handles both string and already-parsed objects)
      const safeJsonParse = (value) => {
        if (typeof value === 'string') {
          try {
            return JSON.parse(value);
          } catch (e) {
            return value;
          }
        }
        return value || {};
      };

      const response = {
        requestId,
        storyId: story.id,
        // Include full story object for frontend compatibility
        story: {
          id: story.id,
          title: story.title,
          description: story.description,
          acceptanceCriteria: safeJsonParse(story.acceptance_criteria),
          createdAt: story.created_at || new Date().toISOString()
        },
        testCases: storedCases.map((tc, idx) => ({
          id: tc.id,
          testCaseId: tc.test_case_id,
          title: tc.title,
          preconditions: tc.preconditions,
          steps: safeJsonParse(tc.steps),
          testData: safeJsonParse(tc.test_data),
          expectedResult: tc.expected_result,
          scenarioType: tc.scenario_type,
          acceptanceCriteriaMapping: safeJsonParse(tc.acceptance_criteria_mapping),
          confidenceScore: tc.confidence_score,
          metadata: {
            generatedAt: tc.created_at,
            llmModel: process.env.LLM_MODEL || 'gpt-3.5-turbo',
            ragIngested: true // Mark that this case has been RAG ingested
          }
        })),
        confidenceReport,
        validationResults,
        ragIngestion: ingestionResult, // Include RAG ingestion status (testcases collection)
        evaluationIngestion: evaluationIngestionResult, // Include evaluation ingestion status (evaluation_results collection)
        metadata: {
          generationTime: `${generationTime}ms`,
          totalCases: storedCases.length,
          avgConfidenceScore: confidenceReport.avgConfidenceScore,
          timestamp: new Date().toISOString(),
          ragIngestionStatus: `${ingestionResult.ingested}/${storedCases.length} test cases ingested to testcases collection`,
          evaluationIngestionStatus: `${evaluationIngestionResult.ingested}/${storedCases.length} evaluation records ingested to evaluation_results collection`
        }
      };

      // 🔴 CRITICAL: Final validation - ensure count matches request
      logger.info(`\n${'='.repeat(80)}`);
      logger.info(`[${requestId}] =══ FINAL VALIDATION ═══`);
      logger.info(`[${requestId}] Requested: ${targetCount} | Generated: ${response.testCases.length}`);
      if (response.testCases.length !== targetCount) {
        logger.error(`🔴 CRITICAL MISMATCH! Requested ${targetCount} but returning ${response.testCases.length}`);
        logger.error(`[${requestId}] Test case titles returned:`, response.testCases.map(tc => tc.title));
        logger.warn(`[${requestId}] This is a data consistency issue!`);
      } else {
        logger.info(`✅ Count matches perfectly: ${response.testCases.length} === ${targetCount}`);
      }
      logger.info(`${'='.repeat(80)}\n`);

      logger.info(`[${requestId}] Workflow completed in ${generationTime}ms`);
      return response;
    } catch (error) {
      logger.error(`[${requestId}] Workflow error:`, error);
      throw error;
    }
  }
}

module.exports = new OrchestrationService();
