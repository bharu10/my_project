// src/controllers/storyController.js
const storyService = require('../services/storyService');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

class StoryController {
  /**
   * Get all user stories
   * GET /api/stories
   */
  async getUserStories(req, res, next) {
    try {
      const userId = req.user.id;
      const { limit = 20, offset = 0 } = req.query;

      logger.info('Fetching user stories', { userId });

      const result = await storyService.getUserStories(
        userId,
        parseInt(limit),
        parseInt(offset)
      );

      return res.status(200).json({
        success: true,
        data: result.stories,
        pagination: result.pagination
      });
    } catch (error) {
      logger.error('Get user stories error:', error);
      next(error);
    }
  }

  /**
   * Get single story
   * GET /api/stories/:storyId
   */
  async getStory(req, res, next) {
    try {
      const { storyId } = req.params;
      const userId = req.user.id;

      logger.info('Fetching story', { storyId, userId });

      const story = await storyService.getStory(storyId);

      // Verify ownership
      if (story.user_id !== userId) {
        throw {
          code: 'UNAUTHORIZED',
          message: 'Cannot access this story',
          statusCode: 403
        };
      }

      return res.status(200).json({
        success: true,
        data: story
      });
    } catch (error) {
      logger.error('Get story error:', error);
      next(error);
    }
  }

  /**
   * Delete story
   * DELETE /api/stories/:storyId
   */
  async deleteStory(req, res, next) {
    try {
      const { storyId } = req.params;
      const userId = req.user.id;

      logger.info('Deleting story', { storyId, userId });

      // Verify ownership
      const story = await storyService.getStory(storyId);
      if (story.user_id !== userId) {
        throw {
          code: 'UNAUTHORIZED',
          message: 'Cannot delete this story',
          statusCode: 403
        };
      }

      const result = await storyService.deleteStory(storyId);

      return res.status(200).json({
        success: true,
        message: 'Story deleted successfully',
        data: result
      });
    } catch (error) {
      logger.error('Delete story error:', error);
      next(error);
    }
  }
}

module.exports = new StoryController();
