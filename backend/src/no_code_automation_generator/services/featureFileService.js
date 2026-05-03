// src/no_code_automation_generator/services/featureFileService.js
const logger = require('../../utils/logger');
const db = require('../../config/database');
const { v4: uuidv4 } = require('uuid');

class FeatureFileService {
  /**
   * Get all feature files for a user
   */
  async getAllFeatureFiles(userId) {
    try {
      const query = `
        SELECT * FROM feature_files
        WHERE user_id = $1
        ORDER BY created_at DESC
      `;
      const result = await db.query(query, [userId]);
      return result.rows || [];
    } catch (error) {
      logger.error('Error fetching feature files:', error);
      throw error;
    }
  }

  /**
   * Get a specific feature file by ID
   */
  async getFeatureFileById(featureId, userId) {
    try {
      const query = `
        SELECT * FROM feature_files
        WHERE id = $1 AND user_id = $2
      `;
      const result = await db.query(query, [featureId, userId]);

      if (!result.rows || result.rows.length === 0) {
        return null;
      }

      const featureFile = result.rows[0];

      // Get scenarios
      const scenariosQuery = `
        SELECT * FROM feature_scenarios
        WHERE feature_id = $1
        ORDER BY created_at ASC
      `;
      const scenariosResult = await db.query(scenariosQuery, [featureId]);
      featureFile.scenarios = scenariosResult.rows || [];

      // Get steps for each scenario
      for (const scenario of featureFile.scenarios) {
        const stepsQuery = `
          SELECT * FROM feature_steps
          WHERE scenario_id = $1
          ORDER BY step_number ASC
        `;
        const stepsResult = await db.query(stepsQuery, [scenario.id]);
        scenario.steps = stepsResult.rows || [];
      }

      return featureFile;
    } catch (error) {
      logger.error('Error fetching feature file:', error);
      throw error;
    }
  }

  /**
   * Create a new feature file
   */
  async createFeatureFile({ title, description, tags, scenarios, userId }) {
    try {
      const featureId = uuidv4();
      const tagsJson = JSON.stringify(tags);

      const query = `
        INSERT INTO feature_files (id, user_id, title, description, tags, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
        RETURNING *
      `;
      const result = await db.query(query, [featureId, userId, title, description, tagsJson]);

      if (!result.rows || result.rows.length === 0) {
        throw new Error('Failed to create feature file');
      }

      const featureFile = result.rows[0];

      // Add scenarios if provided
      if (scenarios && scenarios.length > 0) {
        featureFile.scenarios = [];
        for (const scenario of scenarios) {
          const newScenario = await this.addScenario(featureId, userId, scenario);
          featureFile.scenarios.push(newScenario);
        }
      }

      return featureFile;
    } catch (error) {
      logger.error('Error creating feature file:', error);
      throw error;
    }
  }

  /**
   * Update a feature file
   */
  async updateFeatureFile(featureId, userId, { title, description, tags }) {
    try {
      const tagsJson = tags ? JSON.stringify(tags) : null;

      const query = `
        UPDATE feature_files
        SET title = COALESCE($1, title),
            description = COALESCE($2, description),
            tags = COALESCE($3, tags),
            updated_at = NOW()
        WHERE id = $4 AND user_id = $5
        RETURNING *
      `;
      const result = await db.query(query, [title, description, tagsJson, featureId, userId]);

      if (!result.rows || result.rows.length === 0) {
        return null;
      }

      return result.rows[0];
    } catch (error) {
      logger.error('Error updating feature file:', error);
      throw error;
    }
  }

  /**
   * Delete a feature file
   */
  async deleteFeatureFile(featureId, userId) {
    try {
      // First, delete all related data
      // Delete steps
      const deleteStepsQuery = `
        DELETE FROM feature_steps
        WHERE scenario_id IN (
          SELECT id FROM feature_scenarios WHERE feature_id = $1
        )
      `;
      await db.query(deleteStepsQuery, [featureId]);

      // Delete scenarios
      const deleteScenariosQuery = `
        DELETE FROM feature_scenarios WHERE feature_id = $1
      `;
      await db.query(deleteScenariosQuery, [featureId]);

      // Delete feature file
      const deleteFeatureQuery = `
        DELETE FROM feature_files
        WHERE id = $1 AND user_id = $2
        RETURNING id
      `;
      const result = await db.query(deleteFeatureQuery, [featureId, userId]);

      return result.rows && result.rows.length > 0;
    } catch (error) {
      logger.error('Error deleting feature file:', error);
      throw error;
    }
  }

  /**
   * Add a scenario to a feature file
   */
  async addScenario(featureId, userId, { title, description, type, steps }) {
    try {
      // Verify feature file exists and belongs to user
      const featureQuery = `
        SELECT id FROM feature_files WHERE id = $1 AND user_id = $2
      `;
      const featureResult = await db.query(featureQuery, [featureId, userId]);

      if (!featureResult.rows || featureResult.rows.length === 0) {
        return null;
      }

      const scenarioId = uuidv4();

      const query = `
        INSERT INTO feature_scenarios (id, feature_id, title, description, type, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
        RETURNING *
      `;
      const result = await db.query(query, [scenarioId, featureId, title, description, type]);

      if (!result.rows || result.rows.length === 0) {
        throw new Error('Failed to create scenario');
      }

      const scenario = result.rows[0];

      // Add steps if provided
      if (steps && steps.length > 0) {
        scenario.steps = [];
        for (let i = 0; i < steps.length; i++) {
          const step = steps[i];
          const stepId = uuidv4();

          const stepQuery = `
            INSERT INTO feature_steps (id, scenario_id, step_number, keyword, text, created_at)
            VALUES ($1, $2, $3, $4, $5, NOW())
            RETURNING *
          `;
          const stepResult = await db.query(stepQuery, [
            stepId,
            scenarioId,
            i + 1,
            step.keyword,
            step.text
          ]);

          if (stepResult.rows && stepResult.rows.length > 0) {
            scenario.steps.push(stepResult.rows[0]);
          }
        }
      }

      return scenario;
    } catch (error) {
      logger.error('Error adding scenario:', error);
      throw error;
    }
  }

  /**
   * Update a scenario in a feature file
   */
  async updateScenario(featureId, scenarioId, userId, { title, description, steps }) {
    try {
      // Verify scenario belongs to user's feature file
      const verifyQuery = `
        SELECT fs.id FROM feature_scenarios fs
        JOIN feature_files ff ON fs.feature_id = ff.id
        WHERE fs.id = $1 AND ff.id = $2 AND ff.user_id = $3
      `;
      const verifyResult = await db.query(verifyQuery, [scenarioId, featureId, userId]);

      if (!verifyResult.rows || verifyResult.rows.length === 0) {
        return null;
      }

      // Update scenario
      const query = `
        UPDATE feature_scenarios
        SET title = COALESCE($1, title),
            description = COALESCE($2, description),
            updated_at = NOW()
        WHERE id = $3
        RETURNING *
      `;
      const result = await db.query(query, [title, description, scenarioId]);

      if (!result.rows || result.rows.length === 0) {
        return null;
      }

      const scenario = result.rows[0];

      // Update steps if provided
      if (steps && steps.length > 0) {
        // Delete old steps
        await db.query('DELETE FROM feature_steps WHERE scenario_id = $1', [scenarioId]);

        // Add new steps
        scenario.steps = [];
        for (let i = 0; i < steps.length; i++) {
          const step = steps[i];
          const stepId = uuidv4();

          const stepQuery = `
            INSERT INTO feature_steps (id, scenario_id, step_number, keyword, text, created_at)
            VALUES ($1, $2, $3, $4, $5, NOW())
            RETURNING *
          `;
          const stepResult = await db.query(stepQuery, [
            stepId,
            scenarioId,
            i + 1,
            step.keyword,
            step.text
          ]);

          if (stepResult.rows && stepResult.rows.length > 0) {
            scenario.steps.push(stepResult.rows[0]);
          }
        }
      }

      return scenario;
    } catch (error) {
      logger.error('Error updating scenario:', error);
      throw error;
    }
  }

  /**
   * Delete a scenario from a feature file
   */
  async deleteScenario(featureId, scenarioId, userId) {
    try {
      // Verify scenario belongs to user's feature file
      const verifyQuery = `
        SELECT ff.id FROM feature_scenarios fs
        JOIN feature_files ff ON fs.feature_id = ff.id
        WHERE fs.id = $1 AND ff.id = $2 AND ff.user_id = $3
      `;
      const verifyResult = await db.query(verifyQuery, [scenarioId, featureId, userId]);

      if (!verifyResult.rows || verifyResult.rows.length === 0) {
        return null;
      }

      // Delete steps
      await db.query('DELETE FROM feature_steps WHERE scenario_id = $1', [scenarioId]);

      // Delete scenario
      await db.query('DELETE FROM feature_scenarios WHERE id = $1', [scenarioId]);

      // Return updated feature file
      return this.getFeatureFileById(featureId, userId);
    } catch (error) {
      logger.error('Error deleting scenario:', error);
      throw error;
    }
  }
}

module.exports = new FeatureFileService();
