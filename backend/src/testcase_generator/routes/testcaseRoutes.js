// src/testcase_generator/routes/testcaseRoutes.js
const express = require('express');
const testcaseController = require('../controllers/testcaseController');
const authMiddleware = require('../../middleware/authMiddleware');
const validationMiddleware = require('../../middleware/validationMiddleware');
const schemas = require('../../validators/schemas');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware.authenticateToken);

/**
 * @route   POST /api/testcases/generate
 * @desc    Generate test cases from user story
 * @access  Private
 */
router.post(
  '/generate',
  validationMiddleware.validate(schemas.generateTestCasesSchema, 'body'),
  testcaseController.generateTestCases
);

/**
 * @route   GET /api/stories/:storyId/testcases
 * @desc    Get test cases for a story
 * @access  Private
 */
router.get(
  '/story/:storyId',
  testcaseController.getTestCases
);

/**
 * @route   GET /api/stories/:storyId/testcases/:testcaseId
 * @desc    Get single test case
 * @access  Private
 */
router.get(
  '/story/:storyId/:testcaseId',
  testcaseController.getTestCase
);

/**
 * @route   PUT /api/stories/:storyId/testcases/:testcaseId
 * @desc    Update test case
 * @access  Private
 */
router.put(
  '/story/:storyId/:testcaseId',
  validationMiddleware.validate(schemas.updateTestCaseSchema, 'body'),
  testcaseController.updateTestCase
);

/**
 * @route   DELETE /api/stories/:storyId/testcases/:testcaseId
 * @desc    Delete test case
 * @access  Private
 */
router.delete(
  '/story/:storyId/:testcaseId',
  testcaseController.deleteTestCase
);

/**
 * @route   POST /api/stories/:storyId/testcases/:testcaseId/validate
 * @desc    Validate test case
 * @access  Private
 */
router.post(
  '/story/:storyId/:testcaseId/validate',
  testcaseController.validateTestCase
);

module.exports = router;
