// src/feature_generator/routes/featureRoutes.js
const express = require('express');
const featureController = require('../controllers/featureController');
const authMiddleware = require('../../middleware/authMiddleware');
const validationMiddleware = require('../../middleware/validationMiddleware');
const schemas = require('../../validators/schemas');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware.authenticateToken);

/**
 * @route   POST /api/feature/convert
 * @desc    Convert test case steps to Gherkin feature file
 * @access  Private
 */
router.post(
  '/convert',
  validationMiddleware.validate(schemas.convertToFeatureSchema, 'body'),
  featureController.convertTestCaseToFeature
);

/**
 * @route   POST /api/feature/generate-scripts
 * @desc    Generate test scripts from Gherkin feature file
 * @access  Private
 */
router.post(
  '/generate-scripts',
  validationMiddleware.validate(schemas.generateScriptsFromFeatureSchema, 'body'),
  featureController.generateScriptsFromFeature
);

/**
 * @route   GET /api/feature
 * @desc    Get all feature files for current user
 * @access  Private
 */
router.get(
  '/',
  featureController.getAllFeatureFiles
);

/**
 * @route   GET /api/feature/:storyId
 * @desc    Get feature file for a specific story
 * @access  Private
 */
router.get(
  '/:storyId',
  featureController.getFeatureFile
);

/**
 * @route   DELETE /api/feature/:storyId/:featureId
 * @desc    Delete a feature file
 * @access  Private
 */
router.delete(
  '/:storyId/:featureId',
  featureController.deleteFeatureFile
);

module.exports = router;
