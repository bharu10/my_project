// src/routes/storyRoutes.js
const express = require('express');
const storyController = require('../controllers/storyController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware.authenticateToken);

/**
 * @route   GET /api/stories
 * @desc    Get all user stories
 * @access  Private
 */
router.get(
  '/',
  storyController.getUserStories
);

/**
 * @route   GET /api/stories/:storyId
 * @desc    Get single story
 * @access  Private
 */
router.get(
  '/:storyId',
  storyController.getStory
);

/**
 * @route   DELETE /api/stories/:storyId
 * @desc    Delete story
 * @access  Private
 */
router.delete(
  '/:storyId',
  storyController.deleteStory
);

module.exports = router;
