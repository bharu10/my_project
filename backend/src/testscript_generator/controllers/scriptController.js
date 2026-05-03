// src/testscript_generator/controllers/scriptController.js
const scriptOrchestrationService = require('../services/scriptOrchestrationService');
const scriptService = require('../services/scriptService');
const storyService = require('../../services/storyService');
const logger = require('../../utils/logger');
const { v4: uuidv4 } = require('uuid');

class ScriptController {
  /**
   * Generate test scripts from user story
   * POST /api/scripts/generate
   */
  async generateScripts(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { title, description, acceptanceCriteria, options = {} } = req.body;
      const userId = req.user.id;

      logger.info(`[${requestId}] Script generation started`, {
        title,
        userId,
        acCount: Array.isArray(acceptanceCriteria) ? acceptanceCriteria.length : 0,
        framework: options.framework || 'not specified',
        language: options.language || 'not specified'
      });

      const result = await scriptOrchestrationService.generateScripts(
        userId,
        title,
        description,
        acceptanceCriteria,
        options
      );

      logger.info(`[${requestId}] Script generation completed`, {
        storyId: result.storyId,
        scriptCount: result.scripts.length
      });

      return res.status(201).json({
        success: true,
        data: result,
        meta: {
          requestId,
          generatedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Script generation error:', error);
      next(error);
    }
  }

  /**
   * Get scripts for a story
   */
  async getScripts(req, res, next) {
    try {
      const { storyId } = req.params;
      const { limit = 20, offset = 0 } = req.query;

      logger.info('Fetching scripts', { storyId });

      const scripts = await scriptService.getScripts(
        storyId,
        parseInt(limit),
        parseInt(offset)
      );

      return res.status(200).json({
        success: true,
        data: Array.isArray(scripts) ? scripts : [],
        pagination: {
          total: Array.isArray(scripts) ? scripts.length : 0,
          limit: parseInt(limit),
          offset: parseInt(offset)
        }
      });
    } catch (error) {
      logger.error('Get scripts error:', error);
      next(error);
    }
  }

  /**
   * Get single script
   */
  async getScript(req, res, next) {
    try {
      const { storyId, scriptId } = req.params;

      logger.info('Fetching script', { storyId, scriptId });

      const script = await scriptService.getScript(scriptId);
      if (script.story_id !== storyId) {
        throw { code: 'UNAUTHORIZED', message: 'Script does not belong to this story', statusCode: 403 };
      }

      return res.status(200).json({ success: true, data: script });
    } catch (error) {
      logger.error('Get script error:', error);
      next(error);
    }
  }

  /**
   * Update script
   */
  async updateScript(req, res, next) {
    try {
      const { storyId, scriptId } = req.params;
      const updates = req.body;

      const script = await scriptService.getScript(scriptId);
      if (script.story_id !== storyId) {
        throw { code: 'UNAUTHORIZED', message: 'Cannot update this script', statusCode: 403 };
      }

      const updated = await scriptService.updateScript(scriptId, updates);
      return res.status(200).json({ success: true, data: updated, message: 'Script updated' });
    } catch (error) {
      logger.error('Update script error:', error);
      next(error);
    }
  }

  /**
   * Delete script
   */
  async deleteScript(req, res, next) {
    try {
      const { storyId, scriptId } = req.params;

      const script = await scriptService.getScript(scriptId);
      if (script.story_id !== storyId) {
        throw { code: 'UNAUTHORIZED', message: 'Cannot delete this script', statusCode: 403 };
      }

      await scriptService.deleteScript(scriptId);
      return res.status(200).json({ success: true, message: 'Script deleted' });
    } catch (error) {
      logger.error('Delete script error:', error);
      next(error);
    }
  }

  /**
   * Validate script (re-run rule engine/linter)
   */
  async validateScript(req, res, next) {
    try {
      const { storyId, scriptId } = req.params;
      const script = await scriptService.getScript(scriptId);
      if (script.story_id !== storyId) {
        throw { code: 'UNAUTHORIZED', message: 'Cannot validate this script', statusCode: 403 };
      }

      const ruleEngineService = require('../../services/ruleEngineService');
      const validation = await ruleEngineService.validateScripts([script]);

      return res.status(200).json({ success: true, data: validation[0] });
    } catch (error) {
      logger.error('Validate script error:', error);
      next(error);
    }
  }
}

module.exports = new ScriptController();
