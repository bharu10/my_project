// src/no_code_automation_generator/routes/featureFileRoutes.js
const express = require('express');
const featureFileController = require('../controllers/featureFileController');
const authMiddleware = require('../../middleware/authMiddleware');
const validationMiddleware = require('../../middleware/validationMiddleware');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware.authenticateToken);

/**
 * @route   GET /api/feature-files
 * @desc    Get all feature files for current user
 * @access  Private
 */
router.get('/', featureFileController.getAllFeatureFiles);

/**
 * @route   GET /api/feature-files/:id
 * @desc    Get a specific feature file with scenarios
 * @access  Private
 */
router.get('/:id', featureFileController.getFeatureFileById);

/**
 * @route   POST /api/feature-files
 * @desc    Create a new feature file
 * @access  Private
 */
router.post(
  '/',
  validationMiddleware.validate({ body: 'object' }, 'body'),
  featureFileController.createFeatureFile
);

/**
 * @route   PUT /api/feature-files/:id
 * @desc    Update a feature file
 * @access  Private
 */
router.put('/:id', featureFileController.updateFeatureFile);

/**
 * @route   DELETE /api/feature-files/:id
 * @desc    Delete a feature file
 * @access  Private
 */
router.delete('/:id', featureFileController.deleteFeatureFile);

/**
 * @route   POST /api/feature-files/:id/scenarios
 * @desc    Add a scenario to a feature file
 * @access  Private
 */
router.post('/:id/scenarios', featureFileController.addScenario);

/**
 * @route   PUT /api/feature-files/:featureId/scenarios/:scenarioId
 * @desc    Update a scenario in a feature file
 * @access  Private
 */
router.put('/:featureId/scenarios/:scenarioId', featureFileController.updateScenario);

/**
 * @route   DELETE /api/feature-files/:featureId/scenarios/:scenarioId
 * @desc    Delete a scenario from a feature file
 * @access  Private
 */
router.delete('/:featureId/scenarios/:scenarioId', featureFileController.deleteScenario);

module.exports = router;
