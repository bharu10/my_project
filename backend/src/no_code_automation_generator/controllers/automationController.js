// src/no_code_automation_generator/controllers/automationController.js
const automationService = require('../services/automationService');
const recordingService = require('../services/recordingService');
const executionService = require('../services/executionService');
const logger = require('../../utils/logger');
const { v4: uuidv4 } = require('uuid');

class AutomationController {
  /**
   * Generate code from recording, test case, or manual steps
   * POST /api/automation/generate
   */
  async generateCode(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { storyId = null, mode, input, language = 'javascript', framework = 'playwright' } = req.body;
      const userId = req.user.id;

      logger.info(`[${requestId}] Code generation started`, {
        mode,
        language,
        framework,
        userId,
        storyId,
        hasInput: !!input
      });

      // Validate input
      if (!mode) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_MODE',
            message: 'mode is required. Must be "recording", "testcase", "feature", or "manual_steps"',
            statusCode: 400
          }
        });
      }

      if (!input) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_INPUT',
            message: 'input is required. Provide steps array or object depending on mode',
            statusCode: 400
          }
        });
      }

      let generationResult;

      // Generate code based on mode
      if (mode === 'recording') {
        if (!input.steps || input.steps.length === 0) {
          logger.warn(`[${requestId}] Code generation for empty recording - returning empty template`, { userId });
          generationResult = await automationService.generateFromRecording(input, language, framework);
        } else {
          generationResult = await automationService.generateFromRecording(input, language, framework);
        }
      } else if (mode === 'testcase') {
        generationResult = await automationService.generateFromTestCase(input, language, framework);
      } else if (mode === 'feature') {
        generationResult = await automationService.generateFromFeature(input, language, framework);
      } else if (mode === 'manual_steps') {
        if (!Array.isArray(input) || input.length === 0) {
          logger.warn(`[${requestId}] Code generation from empty steps array - returning empty template`, { userId });
          generationResult = await automationService.generateFromSteps(input || [], language, framework);
        } else {
          generationResult = await automationService.generateFromSteps(input, language, framework);
        }
      } else {
        throw {
          code: 'INVALID_MODE',
          message: `Unknown generation mode: ${mode}. Must be 'recording', 'testcase', 'feature', or 'manual_steps'`,
          statusCode: 400
        };
      }

      logger.info(`[${requestId}] Code generated successfully`, {
        language,
        codeLength: generationResult.code.length,
        stepsCount: generationResult.metadata?.stepsCount || 0
      });

      return res.status(200).json({
        success: true,
        data: generationResult,
        meta: {
          requestId,
          generatedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error(`[${req.requestId}] Code generation error:`, error);
      next(error);
    }
  }

  /**
   * Save automation recording
   * POST /api/automation/record
   * Note: storyId is optional - records can be standalone
   */
  async saveRecording(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { storyId = null, recordingData, generatedCode, language = 'javascript', framework = 'playwright', mode = 'recording', name } = req.body;
      const userId = req.user.id;

      // Validate required fields
      if (!recordingData || !generatedCode || !mode) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_REQUEST',
            message: 'Missing required fields: recordingData, generatedCode, mode',
            statusCode: 400
          }
        });
      }

      logger.info(`[${requestId}] Saving automation recording`, {
        storyId: storyId || 'standalone',
        language,
        framework,
        mode,
        userId
      });

      const recordings = await recordingService.createRecordings(storyId, [
        {
          name: name || `automation-${Date.now()}`,
          recordingData,
          generatedCode,
          language,
          framework,
          mode,
          metadata: { userId, requestId, isStandalone: !storyId }
        }
      ]);

      logger.info(`[${requestId}] Recording saved`, { recordingId: recordings[0].id, isStandalone: !storyId });

      return res.status(201).json({
        success: true,
        data: recordings[0],
        meta: {
          requestId,
          savedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Save recording error:', error);
      next(error);
    }
  }

  /**
   * Get recordings for a story
   * GET /api/automation/story/:storyId
   */
  async getRecordings(req, res, next) {
    try {
      const { storyId } = req.params;
      const { limit = 20, offset = 0 } = req.query;

      logger.info('Fetching automation recordings', { storyId });

      const recordings = await recordingService.getRecordings(
        storyId,
        parseInt(limit),
        parseInt(offset)
      );

      return res.status(200).json({
        success: true,
        data: recordings,
        pagination: {
          total: recordings.length,
          limit: parseInt(limit),
          offset: parseInt(offset)
        }
      });
    } catch (error) {
      logger.error('Get recordings error:', error);
      next(error);
    }
  }

  /**
   * Get single recording
   * GET /api/automation/:recordingId
   */
  async getRecording(req, res, next) {
    try {
      const { recordingId } = req.params;

      logger.info('Fetching automation recording', { recordingId });

      const recording = await recordingService.getRecording(recordingId);

      return res.status(200).json({
        success: true,
        data: recording
      });
    } catch (error) {
      logger.error('Get recording error:', error);
      next(error);
    }
  }

  /**
   * Execute generated code (frontend execution)
   * POST /api/automation/execute
   */
  async executeCode(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { recordingId, code, language = 'javascript', takeScreenshot = false } = req.body;

      logger.info(`[${requestId}] Code execution initiated`, { language, recordingId, codeLength: code?.length });

      // Validate input
      if (!code) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_CODE',
            message: 'code is required for execution',
            statusCode: 400
          }
        });
      }

      // Execute the code
      const executionResult = await executionService.executeCode(code, language, {
        takeScreenshot,
        headless: true // Always run headless on server
      });

      // Update recording with execution result if recordingId provided
      if (recordingId) {
        await recordingService.updateRecording(recordingId, {
          execution_result: executionResult,
          status: executionResult.status === 'success' ? 'executed' : 'failed'
        });
      }

      logger.info(`[${requestId}] Code execution completed`, {
        status: executionResult.status,
        duration: executionResult.duration
      });

      return res.status(200).json({
        success: true,
        data: executionResult,
        meta: {
          requestId,
          executedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error(`[${req.requestId}] Code execution error:`, error);
      next(error);
    }
  }

  /**
   * Fix broken code using MCP Healer
   * POST /api/automation/fix
   */
  async fixCode(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { recordingId, code, error, language = 'javascript' } = req.body;

      logger.info(`[${requestId}] Code fix initiated`, { language, recordingId });

      const fixResult = await automationService.fixCodeWithHealer(code, error, language);

      // Update recording with fixed code if applicable
      if (recordingId && fixResult.fixed) {
        await recordingService.updateRecording(recordingId, {
          generated_code: { code: fixResult.code, original: code, fixes: fixResult.appliedFixes },
          metadata: { fixes_applied: fixResult.appliedFixes }
        });
      }

      logger.info(`[${requestId}] Code fix completed`, { fixed: fixResult.fixed });

      return res.status(200).json({
        success: true,
        data: fixResult,
        meta: {
          requestId,
          fixedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Code fix error:', error);
      next(error);
    }
  }

  /**
   * Update recording
   * PUT /api/automation/:recordingId
   */
  async updateRecording(req, res, next) {
    try {
      const { recordingId } = req.params;
      const updates = req.body;

      logger.info('Updating automation recording', { recordingId });

      const updated = await recordingService.updateRecording(recordingId, updates);

      return res.status(200).json({
        success: true,
        data: updated,
        message: 'Recording updated successfully'
      });
    } catch (error) {
      logger.error('Update recording error:', error);
      next(error);
    }
  }

  /**
   * Delete recording
   * DELETE /api/automation/:recordingId
   */
  async deleteRecording(req, res, next) {
    try {
      const { recordingId } = req.params;

      logger.info('Deleting automation recording', { recordingId });

      await recordingService.deleteRecording(recordingId);

      return res.status(200).json({
        success: true,
        message: 'Recording deleted successfully'
      });
    } catch (error) {
      logger.error('Delete recording error:', error);
      next(error);
    }
  }
}

module.exports = new AutomationController();
