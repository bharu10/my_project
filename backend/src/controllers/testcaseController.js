// src/controllers/testcaseController.js
const orchestrationService = require('../services/orchestrationService');
const testcaseService = require('../testcase_generator/services/testcaseService');
const storyService = require('../services/storyService');
const exportService = require('../services/exportService');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

class TestCaseController {
  /**
   * Generate test cases from user story
   * POST /api/testcases/generate
   */
  async generateTestCases(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { title, description, acceptanceCriteria, options = {} } = req.body;
      const userId = req.user.id;

      logger.info(`════════════════════════════════════════════════`);
      logger.info(`[${requestId}] 🔍 CONTROLLER: RAW REQUEST`);
      logger.info(`Options received:`, {
        generationCountRaw: options?.generationCount,
        type: typeof options?.generationCount,
        parsedAsInt: parseInt(options?.generationCount, 10),
        isNaN: isNaN(parseInt(options?.generationCount, 10)),
        fullOptions: JSON.stringify(options),
        optionsKeys: Object.keys(options)
      });
      logger.info(`════════════════════════════════════════════════`);

      logger.info(`[${requestId}] Test case generation started`, {
        title,
        userId,
        acCount: acceptanceCriteria.length,
        enableRAG: options.enableRAG || false,
        generationCountRequested: options.generationCount !== undefined ? options.generationCount : 'NOT_SET',
        generationCountDefault: 5,
        fullOptions: JSON.stringify(options)
      });

      // Call orchestration service (handles entire 6-phase pipeline + optional RAG)
      const result = await orchestrationService.generateTestCases(
        userId,
        title,
        description,
        acceptanceCriteria,
        options
      );

      logger.info(`[${requestId}] Test case generation completed`, {
        storyId: result.storyId,
        testCaseCount: result.testCases.length,
        requestedCount: options.generationCount !== undefined ? options.generationCount : 5,
        averageConfidence: result.confidenceReport.avgConfidenceScore
      });

      return res.status(201).json({
        success: true,
        data: result,
        meta: {
          requestId,
          generatedAt: new Date().toISOString(),
          duration: result.metadata.generationTime,
          generationCountRequested: options.generationCount,
          generationCountGenerated: result.testCases.length
        }
      });
    } catch (error) {
      logger.error('Test case generation error:', error);
      next(error);
    }
  }

  /**
   * Get test cases for a story
   * GET /api/testcases/:storyId
   */
  async getTestCases(req, res, next) {
    try {
      const { storyId } = req.params;
      const { limit = 20, offset = 0 } = req.query;

      logger.info('Fetching test cases', { storyId });

      const testCases = await testcaseService.getTestCases(
        storyId,
        parseInt(limit),
        parseInt(offset)
      );

      // Ensure we always return an array (empty when none)
      return res.status(200).json({
        success: true,
        data: Array.isArray(testCases) ? testCases : [] ,
        pagination: {
          total: Array.isArray(testCases) ? testCases.length : 0,
          limit: parseInt(limit),
          offset: parseInt(offset)
        }
      });
    } catch (error) {
      logger.error('Get test cases error:', error);
      next(error);
    }
  }

  /**
   * Get single test case details
   * GET /api/testcases/:storyId/:testcaseId
   */
  async getTestCase(req, res, next) {
    try {
      const { storyId, testcaseId } = req.params;

      logger.info('Fetching test case', { storyId, testcaseId });

      const testCase = await testcaseService.getTestCaseById(testcaseId);

      if (testCase.story_id !== storyId) {
        throw {
          code: 'UNAUTHORIZED',
          message: 'Test case does not belong to this story',
          statusCode: 403
        };
      }

      return res.status(200).json({
        success: true,
        data: testCase
      });
    } catch (error) {
      logger.error('Get test case error:', error);
      next(error);
    }
  }

  /**
   * Update test case
   * PUT /api/testcases/:storyId/:testcaseId
   */
  async updateTestCase(req, res, next) {
    try {
      const { storyId, testcaseId } = req.params;
      const { title, preconditions, steps, testData, expectedResult, status } = req.body;

      logger.info('Updating test case', { testcaseId });

      // Verify ownership
      const testCase = await testcaseService.getTestCaseById(testcaseId);
      if (testCase.story_id !== storyId) {
        throw {
          code: 'UNAUTHORIZED',
          message: 'Cannot update this test case',
          statusCode: 403
        };
      }

      const updatedTestCase = await testcaseService.updateTestCase(testcaseId, {
        title,
        preconditions,
        steps,
        testData,
        expectedResult,
        status
      });

      return res.status(200).json({
        success: true,
        data: updatedTestCase,
        message: 'Test case updated successfully'
      });
    } catch (error) {
      logger.error('Update test case error:', error);
      next(error);
    }
  }

  /**
   * Delete test case
   * DELETE /api/testcases/:storyId/:testcaseId
   */
  async deleteTestCase(req, res, next) {
    try {
      const { storyId, testcaseId } = req.params;

      logger.info('Deleting test case', { testcaseId });

      // Verify ownership
      const testCase = await testcaseService.getTestCaseById(testcaseId);
      if (testCase.story_id !== storyId) {
        throw {
          code: 'UNAUTHORIZED',
          message: 'Cannot delete this test case',
          statusCode: 403
        };
      }

      await testcaseService.deleteTestCase(testcaseId);

      return res.status(200).json({
        success: true,
        message: 'Test case deleted successfully'
      });
    } catch (error) {
      logger.error('Delete test case error:', error);
      next(error);
    }
  }

  /**
   * Validate test case
   * POST /api/testcases/:storyId/:testcaseId/validate
   */
  async validateTestCase(req, res, next) {
    try {
      const { storyId, testcaseId } = req.params;

      logger.info('Validating test case', { testcaseId });

      const testCase = await testcaseService.getTestCaseById(testcaseId);
      
      if (testCase.story_id !== storyId) {
        throw {
          code: 'UNAUTHORIZED',
          message: 'Cannot validate this test case',
          statusCode: 403
        };
      }

      // Re-run rule engine on test case
      const ruleEngineService = require('../services/ruleEngineService');
      const validationResults = await ruleEngineService.validateTestCases(
        [testCase],
        [] // No AC mapping since we're validating single case
      );

      return res.status(200).json({
        success: true,
        data: {
          testcaseId,
          validationResults: validationResults[0]
        }
      });
    } catch (error) {
      logger.error('Validate test case error:', error);
      next(error);
    }
  }
}

module.exports = new TestCaseController();
