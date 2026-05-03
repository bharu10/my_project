// src/feature_generator/controllers/featureController.js
const featureService = require('../services/featureService');
const testcaseService = require('../../testcase_generator/services/testcaseService');
const logger = require('../../utils/logger');
const { v4: uuidv4 } = require('uuid');

class FeatureController {
  /**
   * Convert test case steps to Gherkin feature file
   * POST /api/feature/convert
   */
  async convertTestCaseToFeature(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { storyId, testCaseId, stepsText, title, preconditions, expectedResult } = req.body;
      const userId = req.user.id;

      logger.info(`[${requestId}] Feature file conversion started`, {
        storyId,
        testCaseId,
        hasStepsText: Boolean(stepsText),
        userId
      });

      let featureFile;
      let convertedStoryId = storyId || null;
      let convertedTestCaseId = testCaseId || null;

      if (stepsText) {
        featureFile = await featureService.convertStepsToFeature({
          title,
          stepsText,
          preconditions,
          expectedResult
        });
      } else {
        if (!storyId || !testCaseId) {
          return res.status(400).json({
            success: false,
            error: {
              code: 'INVALID_REQUEST',
              message: 'Either stepsText or storyId/testCaseId must be provided'
            }
          });
        }

        // Fetch test case details
        const testCase = await testcaseService.getTestCase(storyId, testCaseId, userId);

        if (!testCase) {
          logger.warn(`[${requestId}] Test case not found`, {
            storyId,
            testCaseId,
            userId
          });
          return res.status(404).json({
            success: false,
            error: {
              code: 'TEST_CASE_NOT_FOUND',
              message: `Test case ${testCaseId} not found`
            }
          });
        }

        featureFile = await featureService.convertTestCaseToFeature(testCase);
      }

      logger.info(`[${requestId}] Feature file conversion completed`, {
        storyId: convertedStoryId,
        testCaseId: convertedTestCaseId,
        featureLength: featureFile.length
      });

      return res.status(200).json({
        success: true,
        data: {
          storyId: convertedStoryId,
          testCaseId: convertedTestCaseId,
          featureText: featureFile,
          format: 'gherkin'
        },
        meta: {
          requestId,
          convertedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Feature conversion error:', error);
      next(error);
    }
  }

  /**
   * Generate test scripts from Gherkin feature file
   * POST /api/feature/generate-scripts
   */
  async generateScriptsFromFeature(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { storyId, featureText, options } = req.body;
      const userId = req.user.id;

      const framework = options?.framework || 'cypress';
      const language = options?.language || 'javascript';

      logger.info(`[${requestId}] Script generation from feature started`, {
        storyId,
        framework,
        language,
        userId
      });

      // Call feature service to generate scripts
      const scripts = await featureService.generateScriptsFromFeature(
        featureText,
        framework,
        language
      );

      logger.info(`[${requestId}] Script generation from feature completed`, {
        storyId,
        scriptCount: scripts.length,
        framework,
        language
      });

      return res.status(201).json({
        success: true,
        data: {
          storyId,
          scripts,
          generatedFrom: 'featureFile'
        },
        meta: {
          requestId,
          generatedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Script generation from feature error:', error);
      next(error);
    }
  }

  /**
   * Get feature file for a story
   * GET /api/feature/:storyId
   */
  async getFeatureFile(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { storyId } = req.params;
      const userId = req.user.id;

      logger.info(`[${requestId}] Fetching feature file`, {
        storyId,
        userId
      });

      const featureFile = await featureService.getFeatureFileForStory(storyId, userId);

      if (!featureFile) {
        logger.warn(`[${requestId}] Feature file not found`, {
          storyId,
          userId
        });
        return res.status(404).json({
          success: false,
          error: {
            code: 'FEATURE_FILE_NOT_FOUND',
            message: `No feature file found for story ${storyId}`
          }
        });
      }

      logger.info(`[${requestId}] Feature file fetched successfully`, {
        storyId
      });

      return res.status(200).json({
        success: true,
        data: featureFile,
        meta: {
          requestId,
          fetchedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Feature file fetch error:', error);
      next(error);
    }
  }

  /**
   * Get all feature files for current user
   * GET /api/feature
   */
  async getAllFeatureFiles(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const userId = req.user.id;
      const { limit = 10, offset = 0 } = req.query;

      logger.info(`[${requestId}] Fetching feature files list`, {
        userId,
        limit,
        offset
      });

      const result = await featureService.getFeatureFilesForUser(userId, limit, offset);

      logger.info(`[${requestId}] Feature files list fetched`, {
        count: result.featureFiles.length,
        total: result.total
      });

      return res.status(200).json({
        success: true,
        data: result.featureFiles,
        pagination: {
          limit: parseInt(limit),
          offset: parseInt(offset),
          total: result.total
        },
        meta: {
          requestId,
          fetchedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Feature files list fetch error:', error);
      next(error);
    }
  }

  /**
   * Delete feature file
   * DELETE /api/feature/:storyId/:featureId
   */
  async deleteFeatureFile(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { storyId, featureId } = req.params;
      const userId = req.user.id;

      logger.info(`[${requestId}] Deleting feature file`, {
        storyId,
        featureId,
        userId
      });

      const result = await featureService.deleteFeatureFile(featureId, userId);

      if (!result) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'FEATURE_FILE_NOT_FOUND',
            message: `Feature file ${featureId} not found`
          }
        });
      }

      logger.info(`[${requestId}] Feature file deleted successfully`, {
        storyId,
        featureId
      });

      return res.status(200).json({
        success: true,
        message: 'Feature file deleted successfully',
        meta: {
          requestId,
          deletedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Feature file deletion error:', error);
      next(error);
    }
  }
}

module.exports = new FeatureController();
