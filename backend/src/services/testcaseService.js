// src/services/testcaseService.js
const { v4: uuidv4 } = require('uuid');
const KnowledgeDocument = require('../rag_pipeline/models/knowledgeDocument');
const logger = require('../utils/logger');
const axios = require('axios');

class TestCaseService {
  /**
   * Create test cases in MongoDB
   */
  async createTestCases(storyId, testCases, confidenceScores) {
    try {
      const createdCases = [];

      for (let i = 0; i < testCases.length; i++) {
        const tc = testCases[i];
        // Use UUID for testCaseId to ensure uniqueness across generations
        const testCaseId = uuidv4();
        const score = confidenceScores[i] || 75;
        const caseId = uuidv4();

        // Infer domain from test case content
        const domain = this.inferDomain(tc);

        // Build content string for search
        const content = this.buildContentString(tc);

        // Generate embeddings
        const embeddings = await this.generateEmbeddings(content);

        // Create knowledge document
        const knowledgeDoc = new KnowledgeDocument({
          documentId: `tc_${caseId}`,
          type: 'test_case',
          domain,
          title: tc.title,
          content,
          testCaseData: {
            storyId,
            testCaseId,
            preconditions: tc.preconditions || '',
            steps: tc.steps || [],
            testData: tc.testData || {},
            expectedResult: tc.expectedResult || '',
            scenarioType: tc.scenarioType || 'POSITIVE',
            acceptanceCriteriaMapping: tc.acceptanceCriteriaMapping || [],
            confidenceScore: score,
          },
          sourceId: caseId,
          sourceType: 'new_generation',
          qualityScore: score,
          tags: [tc.scenarioType || 'POSITIVE', domain].filter(Boolean),
          embeddings,
        });

        await knowledgeDoc.save();

        // Return format compatible with existing code
        createdCases.push({
          id: caseId,
          story_id: storyId,
          test_case_id: testCaseId,
          title: tc.title,
          preconditions: tc.preconditions || '',
          steps: tc.steps || [],
          test_data: tc.testData || {},
          expected_result: tc.expectedResult || '',
          scenario_type: tc.scenarioType || 'POSITIVE',
          confidence_score: score,
          acceptance_criteria_mapping: tc.acceptanceCriteriaMapping || [],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      }

      logger.info(`Created ${createdCases.length} test cases for story ${storyId} in MongoDB`);
      return createdCases;
    } catch (error) {
      logger.error('Test case creation error:', error);
      throw error;
    }
  }

  /**
   * Generate embeddings for text content using Mistral
   */
  async generateEmbeddings(text) {
    const mistralApiKey = process.env.MISTRAL_API_KEY;
    if (!mistralApiKey) {
      logger.warn('Mistral API key not available, returning zero embeddings');
      return new Array(1024).fill(0);
    }

    try {
      const response = await axios.post('https://api.mistral.ai/v1/embeddings', {
        model: 'mistral-embed',
        input: text
      }, {
        headers: {
          'Authorization': `Bearer ${mistralApiKey}`,
          'Content-Type': 'application/json'
        }
      });

      return response.data.data[0].embedding;
    } catch (error) {
      logger.error('Error generating Mistral embeddings:', error.response?.data || error.message);
      return new Array(1024).fill(0);
    }
  }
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

    return 'general';
  }

  /**
   * Build searchable content string from test case
   */
  buildContentString(testCase) {
    const parts = [
      testCase.title,
      testCase.preconditions,
      testCase.expectedResult,
    ];

    if (testCase.steps && Array.isArray(testCase.steps)) {
      const stepTexts = testCase.steps.map(step => 
        typeof step === 'string' ? step : step.action || ''
      );
      parts.push(...stepTexts);
    }

    if (testCase.acceptanceCriteriaMapping && Array.isArray(testCase.acceptanceCriteriaMapping)) {
      parts.push(...testCase.acceptanceCriteriaMapping);
    }

    return parts.filter(Boolean).join(' ');
  }

  /**
   * Get test cases for a story from MongoDB
   */
  async getTestCases(storyId, limit = 20, offset = 0) {
    try {
      // Query MongoDB for test cases by story ID
      const query = { 'testCaseData.storyId': storyId };
      const testCases = await KnowledgeDocument
        .find(query)
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(offset)
        .lean();

      // Transform to expected format
      const rows = testCases.map(tc => ({
        id: tc.sourceId,
        story_id: tc.testCaseData?.storyId || storyId,
        test_case_id: tc.testCaseData?.testCaseId || 'unknown',
        title: tc.title,
        preconditions: tc.testCaseData?.preconditions || '',
        steps: tc.testCaseData?.steps || [],
        test_data: tc.testCaseData?.testData || {},
        expected_result: tc.testCaseData?.expectedResult || '',
        scenario_type: tc.testCaseData?.scenarioType || 'POSITIVE',
        confidence_score: tc.testCaseData?.confidenceScore || 75,
        acceptance_criteria_mapping: tc.testCaseData?.acceptanceCriteriaMapping || [],
        created_at: tc.createdAt?.toISOString() || new Date().toISOString(),
        updated_at: tc.updatedAt?.toISOString() || new Date().toISOString()
      }));

      return rows;
    } catch (error) {
      logger.error('Get test cases error:', error);
      throw error;
    }
  }

  /**
   * Get single test case from MongoDB
   */
  async getTestCase(testCaseId) {
    try {
      const testCase = await KnowledgeDocument.findOne({ sourceId: testCaseId }).lean();

      if (!testCase) {
        throw {
          code: 'NOT_FOUND',
          message: 'Test case not found',
          statusCode: 404
        };
      }

      return {
        id: testCase.sourceId,
        story_id: testCase.testCaseData?.storyId || 'unknown',
        test_case_id: testCase.testCaseData?.testCaseId || 'unknown',
        title: testCase.title,
        preconditions: testCase.testCaseData?.preconditions || '',
        steps: testCase.testCaseData?.steps || [],
        test_data: testCase.testCaseData?.testData || {},
        expected_result: testCase.testCaseData?.expectedResult || '',
        scenario_type: testCase.testCaseData?.scenarioType || 'POSITIVE',
        confidence_score: testCase.testCaseData?.confidenceScore || 75,
        acceptance_criteria_mapping: testCase.testCaseData?.acceptanceCriteriaMapping || [],
        created_at: testCase.createdAt?.toISOString() || new Date().toISOString(),
        updated_at: testCase.updatedAt?.toISOString() || new Date().toISOString()
      };
    } catch (error) {
      logger.error('Get test case error:', error);
      throw error;
    }
  }

  /**
   * Update test case in MongoDB
   */
  async updateTestCase(testCaseId, updates) {
    try {
      const updateData = {
        updatedAt: new Date()
      };

      if (updates.title) {
        updateData.title = updates.title;
        // Rebuild content if title changed
        const testCase = await KnowledgeDocument.findOne({ sourceId: testCaseId });
        if (testCase) {
          const content = this.buildContentString({
            ...testCase.testCaseData,
            title: updates.title
          });
          updateData.content = content;
          // Regenerate embeddings
          updateData.embeddings = await this.generateEmbeddings(content);
        }
      }

      if (updates.expectedResult) {
        updateData['testCaseData.expectedResult'] = updates.expectedResult;
      }

      if (updates.status) {
        updateData['testCaseData.status'] = updates.status;
      }

      if (updates.actualResult) {
        updateData['testCaseData.actualResult'] = updates.actualResult;
      }

      const result = await KnowledgeDocument.findOneAndUpdate(
        { sourceId: testCaseId },
        { $set: updateData },
        { new: true }
      );

      if (!result) {
        throw {
          code: 'NOT_FOUND',
          message: 'Test case not found',
          statusCode: 404
        };
      }

      logger.info(`Updated test case: ${testCaseId}`);
      return result;
    } catch (error) {
      logger.error('Update test case error:', error);
      throw error;
    }
  }

  /**
   * Delete test case from MongoDB
   */
  async deleteTestCase(testCaseId) {
    try {
      const result = await KnowledgeDocument.findOneAndDelete({ sourceId: testCaseId });

      if (!result) {
        throw {
          code: 'NOT_FOUND',
          message: 'Test case not found',
          statusCode: 404
        };
      }

      logger.info(`Deleted test case: ${testCaseId}`);
      return { id: testCaseId };
    } catch (error) {
      logger.error('Delete test case error:', error);
      throw error;
    }
  }
}

module.exports = new TestCaseService();
