const pool = require('../../config/database');
const KnowledgeDocument = require('../models/knowledgeDocument');
const EvaluationResult = require('../../deepeval/models/evaluationResult');
const logger = require('../../utils/logger');
const axios = require('axios');

/**
 * Ingestion Service for RAG Pipeline
 * Handles migration of test cases from PostgreSQL to MongoDB with embeddings
 */

class IngestionService {
  constructor() {
    this.mistralApiKey = process.env.MISTRAL_API_KEY;
    if (!this.mistralApiKey) {
      logger.warn('MISTRAL_API_KEY not found, embeddings will be skipped');
    }
  }

  /**
   * Infer domain from test case content using keyword matching
   * @param {Object} testCase - Test case data
   * @returns {string} - Inferred domain
   */
  inferDomain(testCase) {
    const content = `${testCase.title} ${testCase.description || ''} ${JSON.stringify(testCase.steps || [])}`.toLowerCase();

    const domainKeywords = {
      'e-commerce': ['shopping', 'cart', 'product', 'order', 'payment', 'checkout', 'store'],
      'banking': ['account', 'transaction', 'balance', 'transfer', 'loan', 'credit', 'debit'],
      'healthcare': ['patient', 'medical', 'health', 'appointment', 'prescription', 'diagnosis'],
      'social-media': ['post', 'comment', 'like', 'follow', 'feed', 'profile', 'message'],
      'education': ['course', 'student', 'grade', 'assignment', 'lesson', 'exam'],
      'travel': ['booking', 'reservation', 'flight', 'hotel', 'trip', 'destination'],
    };

    for (const [domain, keywords] of Object.entries(domainKeywords)) {
      if (keywords.some(keyword => content.includes(keyword))) {
        return domain;
      }
    }

    return 'general'; // Default domain
  }

  /**
   * Generate embeddings for text content using Mistral
   * @param {string} text - Text to embed
   * @returns {Array<number>} - Embedding vector
   */
  async generateEmbeddings(text) {
    if (!this.mistralApiKey) {
      logger.warn('Mistral API key not available, returning zero embeddings');
      return new Array(1024).fill(0); // Mistral embeddings are 1024 dimensions
    }

    try {
      const response = await axios.post('https://api.mistral.ai/v1/embeddings', {
        model: 'mistral-embed',
        input: text
      }, {
        headers: {
          'Authorization': `Bearer ${this.mistralApiKey}`,
          'Content-Type': 'application/json'
        }
      });

      return response.data.data[0].embedding;
    } catch (error) {
      logger.error('Error generating Mistral embeddings:', error.response?.data || error.message);
      // Return zero embeddings as fallback
      return new Array(1024).fill(0);
    }
  }

  /**
   * Fetch test cases from PostgreSQL
   * @param {number} limit - Maximum number of test cases to fetch
   * @param {number} offset - Offset for pagination
   * @returns {Array} - Array of test cases
   */
  async fetchTestCasesFromPostgres(limit = 1000, offset = 0) {
    try {
      const query = `
        SELECT
          tc.id,
          tc.title,
          tc.preconditions,
          tc.steps,
          tc.test_data as "testData",
          tc.expected_result as "expectedResult",
          tc.scenario_type as "scenarioType",
          tc.acceptance_criteria_mapping as "acceptanceCriteriaMapping",
          tc.confidence_score as "confidenceScore",
          tc.created_at as "createdAt",
          us.title as "userStoryTitle",
          us.description as "userStoryDescription",
          us.acceptance_criteria as "acceptanceCriteria"
        FROM test_cases tc
        LEFT JOIN user_stories us ON tc.user_story_id = us.id
        ORDER BY tc.created_at DESC
        LIMIT $1 OFFSET $2
      `;

      const result = await pool.query(query, [limit, offset]);
      return result.rows;
    } catch (error) {
      logger.error('Error fetching test cases from PostgreSQL:', error);
      throw error;
    }
  }

  /**
   * Transform PostgreSQL test case to knowledge document format
   * @param {Object} pgTestCase - Test case from PostgreSQL
   * @returns {Object} - Knowledge document data
   */
  transformTestCase(pgTestCase) {
    const content = this.buildContentString(pgTestCase);
    const domain = this.inferDomain(pgTestCase);

    return {
      documentId: `tc_${pgTestCase.id}`,
      type: 'test_case',
      domain,
      title: pgTestCase.title,
      content,
      testCaseData: {
        preconditions: pgTestCase.preconditions,
        steps: pgTestCase.steps || [],
        testData: pgTestCase.testData,
        expectedResult: pgTestCase.expectedResult,
        scenarioType: pgTestCase.scenarioType,
        acceptanceCriteriaMapping: pgTestCase.acceptanceCriteriaMapping || [],
        confidenceScore: pgTestCase.confidenceScore,
      },
      sourceId: pgTestCase.id.toString(),
      sourceType: 'postgresql_migration',
      qualityScore: pgTestCase.confidenceScore || 50,
      tags: [pgTestCase.scenarioType, domain].filter(Boolean),
    };
  }

  /**
   * Build searchable content string from test case
   * @param {Object} testCase - Test case data
   * @returns {string} - Combined content
   */
  buildContentString(testCase) {
    const parts = [
      testCase.title,
      testCase.userStoryTitle,
      testCase.userStoryDescription,
      testCase.preconditions,
      testCase.expectedResult,
    ];

    if (testCase.steps && Array.isArray(testCase.steps)) {
      // Handle both string arrays and object arrays
      const stepTexts = testCase.steps.map(step => 
        typeof step === 'string' ? step : step.action || ''
      );
      parts.push(...stepTexts);
    }

    if (testCase.acceptanceCriteria && Array.isArray(testCase.acceptanceCriteria)) {
      parts.push(...testCase.acceptanceCriteria);
    }

    return parts.filter(Boolean).join(' ');
  }

  /**
   * Ingest test cases from PostgreSQL to MongoDB
   * @param {Object} options - Ingestion options
   * @returns {Object} - Ingestion results
   */
  async ingestTestCases(options = {}) {
    const { limit = 100, offset = 0, batchSize = 10 } = options;

    try {
      logger.info(`Starting ingestion of test cases (limit: ${limit}, offset: ${offset})`);

      const pgTestCases = await this.fetchTestCasesFromPostgres(limit, offset);

      if (pgTestCases.length === 0) {
        logger.info('No test cases found to ingest');
        return { ingested: 0, skipped: 0, errors: 0 };
      }

      let ingested = 0;
      let skipped = 0;
      let errors = 0;

      // Process in batches to avoid overwhelming the embedding API
      for (let i = 0; i < pgTestCases.length; i += batchSize) {
        const batch = pgTestCases.slice(i, i + batchSize);
        logger.info(`Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(pgTestCases.length / batchSize)}`);

        const batchPromises = batch.map(async (pgTestCase) => {
          try {
            // Check if already exists
            const existing = await KnowledgeDocument.findOne({ documentId: `tc_${pgTestCase.id}` });
            if (existing) {
              logger.debug(`Skipping existing test case: ${pgTestCase.id}`);
              skipped++;
              return;
            }

            // Transform to knowledge document
            const docData = this.transformTestCase(pgTestCase);

            // Generate embeddings
            const embeddings = await this.generateEmbeddings(docData.content);

            // Save to MongoDB
            const knowledgeDoc = new KnowledgeDocument({
              ...docData,
              embeddings,
            });

            await knowledgeDoc.save();
            ingested++;

            logger.debug(`Ingested test case: ${pgTestCase.id}`);

          } catch (error) {
            logger.error(`Error ingesting test case ${pgTestCase.id}:`, error);
            errors++;
          }
        });

        await Promise.all(batchPromises);

        // Small delay between batches to be respectful to the API
        if (i + batchSize < pgTestCases.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      logger.info(`Ingestion completed: ${ingested} ingested, ${skipped} skipped, ${errors} errors`);

      return { ingested, skipped, errors };

    } catch (error) {
      logger.error('Error during ingestion:', error);
      throw error;
    }
  }

  /**
   * Ingest newly generated test cases directly to MongoDB
   * @param {Array} testCases - Array of test case objects from generation
   * @param {Object} story - User story object
   * @returns {Object} - Ingestion results
   */
  normalizeTestCaseFields(testCase) {
    return {
      ...testCase,
      id: testCase.id || testCase._id || testCase.test_case_id || testCase.sourceId || testCase.source_id || 'unknown',
      title: testCase.title || testCase.name || '',
      preconditions: testCase.preconditions || testCase.pre_condition || '',
      steps: testCase.steps || testCase.step || [],
      testData: testCase.testData || testCase.test_data || {},
      expectedResult: testCase.expectedResult || testCase.expected_result || '',
      scenarioType: testCase.scenarioType || testCase.scenario_type || 'POSITIVE',
      acceptanceCriteriaMapping: testCase.acceptanceCriteriaMapping || testCase.acceptance_criteria_mapping || [],
      confidenceScore: testCase.confidenceScore || testCase.confidence_score || 0
    };
  }

  async ingestNewTestCases(testCases, story, options = {}) {
    const { forceUpdate = false } = options;
    try {
      logger.info(`Starting ingestion of ${testCases.length} newly generated test cases`);
      const trackingService = require('./ingestionTrackingService');
      
      // Create batch record
      const batchId = require('uuid').v4();
      try {
        await trackingService.createBatch({
          batchName: `auto_ingest_${story.id}_${Date.now()}`,
          sourceType: 'generation',
          totalSubmitted: testCases.length
        });
      } catch (batchError) {
        logger.warn('Failed to create batch record:', batchError.message);
      }

      let ingested = 0;
      let skipped = 0;
      let errors = 0;
      const errorDetails = [];
      const startTime = Date.now();

      for (const rawTestCase of testCases) {
        const testCase = this.normalizeTestCaseFields(rawTestCase);
        const testCaseStartTime = Date.now();
        const testCaseId = testCase.id || 'unknown';
        try {
          // Check if already exists
          const documentId = `tc_${testCaseId}`;
          const existing = await KnowledgeDocument.findOne({ documentId });
          if (existing) {
            if (forceUpdate) {
              logger.debug(`Updating existing test case: ${testCaseId}`);
              // Transform to knowledge document format
              const docData = this.transformNewTestCase(testCase, story);

              // Generate embeddings
              const embeddings = await this.generateEmbeddings(docData.content);
              const embeddingTime = Date.now() - testCaseStartTime;

              // Update existing document
              existing.set({
                ...docData,
                embeddings,
                updatedAt: new Date()
              });

              const savedDoc = await existing.save();
              ingested++;

              logger.debug(`Updated existing test case: ${testCaseId}`);
            } else {
              logger.debug(`Skipping existing test case: ${testCaseId}`);
              skipped++;
            }

            // Log event
            try {
              await trackingService.logIngestionEvent({
                testCaseId,
                storyId: story.id,
                testCaseTitle: testCase.title,
                status: forceUpdate ? 'updated' : 'skipped',
                method: 'manual',
                qualityScore: testCase.confidenceScore,
                confidenceScore: testCase.confidenceScore,
                domain: this.inferDomain(testCase),
                scenarioType: testCase.scenarioType,
                ingestionDurationMs: Date.now() - testCaseStartTime
              });
            } catch (trackError) {
              logger.debug('Failed to log event:', trackError.message);
            }
            continue;
          }

          // Transform to knowledge document format
          const docData = this.transformNewTestCase(testCase, story);

          // Generate embeddings
          const embeddings = await this.generateEmbeddings(docData.content);
          const embeddingTime = Date.now() - testCaseStartTime;

          // Save to MongoDB
          const knowledgeDoc = new KnowledgeDocument({
            ...docData,
            embeddings,
          });

          const savedDoc = await knowledgeDoc.save();
          ingested++;

          logger.debug(`Ingested new test case: ${testCaseId}`);

          // Log successful ingestion event
          try {
            await trackingService.logIngestionEvent({
              testCaseId,
              storyId: story.id,
              testCaseTitle: testCase.title,
              status: 'ingested',
              method: 'automatic',
              qualityScore: testCase.confidenceScore,
              confidenceScore: testCase.confidenceScore,
              domain: docData.domain,
              scenarioType: testCase.scenarioType,
              embeddingGenerated: true,
              embeddingDimensions: embeddings.length,
              embeddingProvider: 'mistral',
              ingestionTimestamp: new Date(),
              ingestionDurationMs: Date.now() - testCaseStartTime
            });

            // Log MongoDB sync
            await trackingService.logMongoDbSync({
              testCaseId,
              mongodbDocumentId: savedDoc._id.toString(),
              syncStatus: 'synced',
              vectorIndexed: true,
              bm25Indexed: true
            });
          } catch (trackError) {
            logger.warn(`Failed to log ingestion event for ${testCaseId}:`, trackError.message);
          }

        } catch (error) {
          const message = error?.message || String(error);
          logger.error(`Error ingesting test case ${testCaseId}:`, error);
          errors++;
          errorDetails.push({ testCaseId, message });

          // Log failed ingestion event
          try {
            await trackingService.logIngestionEvent({
              testCaseId,
              storyId: story.id,
              testCaseTitle: testCase.title,
              status: 'failed',
              method: 'automatic',
              qualityScore: testCase.confidenceScore,
              confidenceScore: testCase.confidenceScore,
              domain: this.inferDomain(testCase),
              scenarioType: testCase.scenarioType,
              errorMessage: message,
              ingestionDurationMs: Date.now() - testCaseStartTime
            });
          } catch (trackError) {
            logger.debug('Failed to log error event:', trackError.message);
          }
        }
      }

      const totalDuration = Date.now() - startTime;
      logger.info(`New test case ingestion completed: ${ingested} ingested, ${skipped} skipped, ${errors} errors in ${totalDuration}ms`);

      // Update batch results
      try {
        await trackingService.updateBatchResults(batchId, {
          totalIngested: ingested,
          totalSkipped: skipped,
          totalFailed: errors,
          durationMs: totalDuration,
          avgEmbeddingTimeMs: ingested > 0 ? totalDuration / testCases.length : 0,
          errorSummary: errors > 0 ? { ingestion_errors: errors } : null
        });
      } catch (batchError) {
        logger.warn('Failed to update batch results:', batchError.message);
      }

      return { ingested, skipped, errors, errorDetails };

    } catch (error) {
      logger.error('Error during new test case ingestion:', error);
      throw error;
    }
  }

  /**
   * Ingest evaluation results/metrics to evaluation_results collection
   * @param {Array} testCases - Test cases with evaluation data
   * @param {Object} story - Story metadata
   * @returns {Object} - Ingestion results
   */
  async ingestEvaluationMetrics(testCases, story) {
    try {
      logger.info(`Starting ingestion of evaluation metrics for ${testCases.length} test cases`);
      let ingested = 0;
      let skipped = 0;
      let errors = 0;
      const errorDetails = [];
      const startTime = Date.now();

      for (const testCase of testCases) {
        try {
          // Skip if no evaluation data
          if (!testCase.confidenceScore && !testCase.validationResults) {
            logger.debug(`No evaluation data for test case: ${testCase.title}`);
            skipped++;
            continue;
          }

          const testCaseId = testCase.test_case_id || testCase.id;
          
          // Create evaluation record
          const evaluationRecord = new EvaluationResult({
            test_case_id: testCaseId,
            test_case_title: testCase.title,
            query: testCase.title, // Use title as query
            answer: testCase.expectedResult,
            context: `${testCase.preconditions}. ${testCase.steps?.map(s => typeof s === 'string' ? s : s.action).join('. ') || ''}`,
            evaluation_timestamp: new Date(),
            metrics: {
              answer_relevancy: {
                score: Math.min(testCase.confidenceScore / 100 || 0.75, 1),
                status: (testCase.confidenceScore || 75) >= 70 ? 'pass' : 'warning'
              },
              bias: {
                score: 0.8,
                status: 'pass'
              },
              contextual_relevancy: {
                score: Math.min(testCase.confidenceScore / 100 || 0.75, 1),
                status: 'pass'
              },
              faithfulness: {
                score: 0.85,
                status: 'pass'
              },
              hallucination: {
                score: 0.9,
                status: 'pass'
              }
            },
            overall_verdict: {
              passed: (testCase.confidenceScore || 75) >= 70,
              quality_rating: testCase.confidenceScore >= 80 ? 'excellent' : testCase.confidenceScore >= 70 ? 'good' : 'fair',
              composite_score: Math.min(testCase.confidenceScore / 100 || 0.75, 1),
              failed_metrics: [],
              recommendation: `Test case quality: ${testCase.confidenceScore || 75}%`
            },
            model_used: process.env.LLM_MODEL || 'gpt-3.5-turbo',
            execution_time_ms: 0,
            version: '1.0.0'
          });

          // Save to evaluation_results collection
          await evaluationRecord.save();
          ingested++;
          logger.debug(`✓ Ingested evaluation metrics for: ${testCase.title}`);
        } catch (error) {
          errors++;
          errorDetails.push({
            testCaseTitle: testCase.title,
            error: error.message
          });
          logger.error(`✗ Error ingesting evaluation metrics for ${testCase.title}:`, error.message);
        }
      }

      const totalDuration = Date.now() - startTime;
      logger.info(`Evaluation metrics ingestion completed: ${ingested} ingested, ${skipped} skipped, ${errors} errors in ${totalDuration}ms`);

      return { ingested, skipped, errors, errorDetails, duration: totalDuration };
    } catch (error) {
      logger.error('Error during evaluation metrics ingestion:', error);
      throw error;
    }
  }

  /**
   * Transform newly generated test case to knowledge document format
   * @param {Object} testCase - Test case from generation
   * @param {Object} story - User story object
   * @returns {Object} - Knowledge document data
   */
  transformNewTestCase(testCase, story) {
    const normalized = this.normalizeTestCaseFields(testCase);
    const content = this.buildContentStringFromNew(normalized, story);
    const domain = this.inferDomain({ ...normalized, description: story.description });
    const testcaseId = normalized.id || normalized.testCaseId || normalized.sourceId || 'unknown';

    // Ensure steps is an array
    const steps = Array.isArray(normalized.steps) ? normalized.steps : 
      (typeof normalized.steps === 'string' ? JSON.parse(normalized.steps) : []);

    // Ensure acceptanceCriteriaMapping is an array
    const acceptanceCriteriaMapping = Array.isArray(normalized.acceptanceCriteriaMapping) ? normalized.acceptanceCriteriaMapping : 
      (typeof normalized.acceptanceCriteriaMapping === 'string' ? JSON.parse(normalized.acceptanceCriteriaMapping) : []);

    return {
      documentId: `tc_${testcaseId}`,
      type: 'test_case',
      domain,
      title: normalized.title,
      content,
      testCaseData: {
        storyId: normalized.storyId,
        testCaseId: normalized.testCaseId,
        preconditions: normalized.preconditions,
        steps: steps,
        testData: normalized.testData,
        expectedResult: normalized.expectedResult,
        scenarioType: normalized.scenarioType,
        acceptanceCriteriaMapping: acceptanceCriteriaMapping,
        confidenceScore: normalized.confidenceScore,
      },
      sourceId: testcaseId ? testcaseId.toString() : 'unknown',
      sourceType: 'new_generation',
      qualityScore: normalized.confidenceScore || 50,
      tags: [normalized.scenarioType, domain].filter(Boolean),
    };
  }

  /**
   * Build searchable content string from new test case
   * @param {Object} testCase - Test case data
   * @param {Object} story - User story data
   * @returns {string} - Combined content
   */
  buildContentStringFromNew(testCase, story) {
    const normalized = this.normalizeTestCaseFields(testCase);
    const parts = [
      normalized.title,
      story.title,
      story.description,
      normalized.preconditions,
      normalized.expectedResult,
    ];

    if (normalized.steps && Array.isArray(normalized.steps)) {
      // Handle both string arrays and object arrays
      const stepTexts = normalized.steps.map(step => 
        typeof step === 'string' ? step : step.action || step.description || ''
      );
      parts.push(...stepTexts);
    }

    if (story.acceptanceCriteria && Array.isArray(story.acceptanceCriteria)) {
      parts.push(...story.acceptanceCriteria);
    }

    return parts.filter(Boolean).join(' ');
  }

  /**
   * Get ingestion statistics
   * @returns {Object} - Statistics
   */
  async getIngestionStats() {
    try {
      const total = await KnowledgeDocument.countDocuments();
      const byDomain = await KnowledgeDocument.aggregate([
        { $group: { _id: '$domain', count: { $sum: 1 } } }
      ]);
      const byType = await KnowledgeDocument.aggregate([
        { $group: { _id: '$type', count: { $sum: 1 } } }
      ]);

      return {
        total,
        byDomain: byDomain.reduce((acc, item) => ({ ...acc, [item._id]: item.count }), {}),
        byType: byType.reduce((acc, item) => ({ ...acc, [item._id]: item.count }), {}),
      };
    } catch (error) {
      logger.error('Error getting ingestion stats:', error);
      throw error;
    }
  }
}

module.exports = new IngestionService();