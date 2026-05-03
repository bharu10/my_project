// src/services/storyService.js
const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const logger = require('../utils/logger');

class StoryService {
  /**
   * Create a user story
   */
  async createStory(userId, title, description, acceptanceCriteria) {
    try {
      const storyId = uuidv4();
      
      const result = await db.query(
        `INSERT INTO user_stories (id, user_id, title, description, acceptance_criteria)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [storyId, userId, title, description, JSON.stringify(acceptanceCriteria)]
      );

      // In mock mode, result.rows will be empty, so return a mock story object
      if (result.rows.length === 0) {
        logger.info(`Story created (mock mode): ${storyId}`);
        return {
          id: storyId,
          user_id: userId,
          title,
          description,
          acceptance_criteria: acceptanceCriteria,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
      }

      logger.info(`Story created: ${storyId}`);
      return result.rows[0];
    } catch (error) {
      logger.error('Story creation error:', error);
      throw error;
    }
  }

  /**
   * Get user stories with pagination
   */
  async getUserStories(userId, limit = 20, offset = 0) {
    try {
      // Get total count
      const countResult = await db.query(
        'SELECT COUNT(*) FROM user_stories WHERE user_id = $1',
        [userId]
      );
      const total = parseInt(countResult.rows[0].count);

      // Get paginated results
      const result = await db.query(
        `SELECT * FROM user_stories WHERE user_id = $1 
         ORDER BY created_at DESC
         LIMIT $2 OFFSET $3`,
        [userId, limit, offset]
      );

      return {
        stories: result.rows.map(story => ({
          ...story,
          acceptanceCriteria: JSON.parse(story.acceptance_criteria)
        })),
        pagination: {
          limit,
          offset,
          total,
          hasMore: offset + limit < total
        }
      };
    } catch (error) {
      logger.error('Get stories error:', error);
      throw error;
    }
  }

  /**
   * Get single story
   */
  async getStory(storyId, ownerId = null) {
    try {
      const result = await db.query(
        'SELECT * FROM user_stories WHERE id = $1',
        [storyId]
      );

      if (result.rows.length === 0) {
        // If DB is not connected (mock mode), return a mock story so features still work in dev
        if (!db.isConnected()) {
          return {
            id: storyId,
            user_id: ownerId || 'dev-user-1',
            title: 'Mock Story',
            description: '',
            acceptanceCriteria: [],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          };
        }

        throw {
          code: 'NOT_FOUND',
          message: 'Story not found',
          statusCode: 404
        };
      }

      const story = result.rows[0];
      return {
        ...story,
        acceptanceCriteria: JSON.parse(story.acceptance_criteria)
      };
    } catch (error) {
      logger.error('Get story error:', error);
      throw error;
    }
  }

  /**
   * Delete story and related test cases
   */
  async deleteStory(storyId) {
    try {
      // Count test cases
      const countResult = await db.query(
        'SELECT COUNT(*) FROM test_cases WHERE story_id = $1',
        [storyId]
      );
      const testCaseCount = parseInt(countResult.rows[0].count);

      // Delete story (cascade will delete test cases)
      const result = await db.query(
        'DELETE FROM user_stories WHERE id = $1 RETURNING id',
        [storyId]
      );

      if (result.rows.length === 0) {
        throw {
          code: 'NOT_FOUND',
          message: 'Story not found',
          statusCode: 404
        };
      }

      logger.info(`Story deleted: ${storyId} with ${testCaseCount} test cases`);
      return { storyId, deletedTestCaseCount: testCaseCount };
    } catch (error) {
      logger.error('Delete story error:', error);
      throw error;
    }
  }
}

module.exports = new StoryService();
