// src/no_code_automation_generator/controllers/featureFileController.js
const featureFileService = require('../services/featureFileService');
const logger = require('../../utils/logger');
const { v4: uuidv4 } = require('uuid');

class FeatureFileController {
  /**
   * Get all feature files for current user
   * GET /api/feature-files
   */
  async getAllFeatureFiles(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const userId = req.user.id;

      logger.info(`[${requestId}] Fetching all feature files`, { userId });

      const featureFiles = await featureFileService.getAllFeatureFiles(userId);

      logger.info(`[${requestId}] Feature files fetched successfully`, {
        count: featureFiles.length
      });

      return res.status(200).json({
        success: true,
        data: featureFiles,
        meta: { requestId, count: featureFiles.length }
      });
    } catch (error) {
      logger.error(`[${req.requestId}] Error fetching feature files:`, error);
      next(error);
    }
  }

  /**
   * Get a specific feature file by ID
   * GET /api/feature-files/:id
   */
  async getFeatureFileById(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { id } = req.params;
      const userId = req.user.id;

      logger.info(`[${requestId}] Fetching feature file`, { featureId: id, userId });

      const featureFile = await featureFileService.getFeatureFileById(id, userId);

      if (!featureFile) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Feature file not found',
            statusCode: 404
          }
        });
      }

      logger.info(`[${requestId}] Feature file fetched successfully`, {
        featureId: id,
        scenariosCount: featureFile.scenarios?.length || 0
      });

      return res.status(200).json({
        success: true,
        data: featureFile,
        meta: { requestId }
      });
    } catch (error) {
      logger.error(`[${req.requestId}] Error fetching feature file:`, error);
      next(error);
    }
  }

  /**
   * Create a new feature file
   * POST /api/feature-files
   */
  async createFeatureFile(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { title, description, tags, scenarios } = req.body;
      const userId = req.user.id;

      logger.info(`[${requestId}] Creating feature file`, {
        title,
        userId,
        scenariosCount: scenarios?.length || 0
      });

      const featureFile = await featureFileService.createFeatureFile({
        title,
        description,
        tags: tags || [],
        scenarios: scenarios || [],
        userId
      });

      logger.info(`[${requestId}] Feature file created successfully`, {
        featureId: featureFile.id
      });

      return res.status(201).json({
        success: true,
        data: featureFile,
        meta: { requestId }
      });
    } catch (error) {
      logger.error(`[${req.requestId}] Error creating feature file:`, error);
      next(error);
    }
  }

  /**
   * Update a feature file
   * PUT /api/feature-files/:id
   */
  async updateFeatureFile(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { id } = req.params;
      const { title, description, tags } = req.body;
      const userId = req.user.id;

      logger.info(`[${requestId}] Updating feature file`, {
        featureId: id,
        userId
      });

      const featureFile = await featureFileService.updateFeatureFile(id, userId, {
        title,
        description,
        tags
      });

      if (!featureFile) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Feature file not found',
            statusCode: 404
          }
        });
      }

      logger.info(`[${requestId}] Feature file updated successfully`, {
        featureId: id
      });

      return res.status(200).json({
        success: true,
        data: featureFile,
        meta: { requestId }
      });
    } catch (error) {
      logger.error(`[${req.requestId}] Error updating feature file:`, error);
      next(error);
    }
  }

  /**
   * Delete a feature file
   * DELETE /api/feature-files/:id
   */
  async deleteFeatureFile(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { id } = req.params;
      const userId = req.user.id;

      logger.info(`[${requestId}] Deleting feature file`, {
        featureId: id,
        userId
      });

      const success = await featureFileService.deleteFeatureFile(id, userId);

      if (!success) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Feature file not found',
            statusCode: 404
          }
        });
      }

      logger.info(`[${requestId}] Feature file deleted successfully`, {
        featureId: id
      });

      return res.status(200).json({
        success: true,
        data: { id },
        meta: { requestId }
      });
    } catch (error) {
      logger.error(`[${req.requestId}] Error deleting feature file:`, error);
      next(error);
    }
  }

  /**
   * Add a scenario to a feature file
   * POST /api/feature-files/:id/scenarios
   */
  async addScenario(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { id } = req.params;
      const { title, description, type, steps } = req.body;
      const userId = req.user.id;

      logger.info(`[${requestId}] Adding scenario to feature file`, {
        featureId: id,
        stepsCount: steps?.length || 0
      });

      const featureFile = await featureFileService.addScenario(id, userId, {
        title,
        description,
        type: type || 'normal',
        steps: steps || []
      });

      if (!featureFile) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Feature file not found',
            statusCode: 404
          }
        });
      }

      logger.info(`[${requestId}] Scenario added successfully`, {
        featureId: id,
        scenariosCount: featureFile.scenarios?.length || 0
      });

      return res.status(201).json({
        success: true,
        data: featureFile,
        meta: { requestId }
      });
    } catch (error) {
      logger.error(`[${req.requestId}] Error adding scenario:`, error);
      next(error);
    }
  }

  /**
   * Update a scenario in a feature file
   * PUT /api/feature-files/:featureId/scenarios/:scenarioId
   */
  async updateScenario(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { featureId, scenarioId } = req.params;
      const { title, description, steps } = req.body;
      const userId = req.user.id;

      logger.info(`[${requestId}] Updating scenario`, {
        featureId,
        scenarioId,
        stepsCount: steps?.length || 0
      });

      const featureFile = await featureFileService.updateScenario(featureId, scenarioId, userId, {
        title,
        description,
        steps
      });

      if (!featureFile) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Feature file or scenario not found',
            statusCode: 404
          }
        });
      }

      logger.info(`[${requestId}] Scenario updated successfully`, {
        featureId,
        scenarioId
      });

      return res.status(200).json({
        success: true,
        data: featureFile,
        meta: { requestId }
      });
    } catch (error) {
      logger.error(`[${req.requestId}] Error updating scenario:`, error);
      next(error);
    }
  }

  /**
   * Delete a scenario from a feature file
   * DELETE /api/feature-files/:featureId/scenarios/:scenarioId
   */
  async deleteScenario(req, res, next) {
    try {
      const requestId = req.requestId || uuidv4();
      const { featureId, scenarioId } = req.params;
      const userId = req.user.id;

      logger.info(`[${requestId}] Deleting scenario`, {
        featureId,
        scenarioId
      });

      const featureFile = await featureFileService.deleteScenario(featureId, scenarioId, userId);

      if (!featureFile) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Feature file or scenario not found',
            statusCode: 404
          }
        });
      }

      logger.info(`[${requestId}] Scenario deleted successfully`, {
        featureId,
        scenarioId
      });

      return res.status(200).json({
        success: true,
        data: featureFile,
        meta: { requestId }
      });
    } catch (error) {
      logger.error(`[${req.requestId}] Error deleting scenario:`, error);
      next(error);
    }
  }
}

module.exports = new FeatureFileController();
