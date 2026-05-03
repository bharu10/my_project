// src/routes/configRoutes.js
const express = require('express');
const configController = require('../controllers/configController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * @route   GET /api/config/environment
 * @desc    Get current environment configuration (model, provider, etc.)
 * @access  Public
 */
router.get('/environment', configController.getEnvironmentConfig);

/**
 * @route   GET /api/config/llm
 * @desc    Get current LLM configuration
 * @access  Public
 */
router.get('/llm', configController.getLLMConfig);

module.exports = router;
