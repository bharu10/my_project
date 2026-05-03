// src/no_code_automation_generator/routes/automationRoutes.js
const express = require('express');
const automationController = require('../controllers/automationController');
const recorderController = require('../controllers/recorderController');
const authMiddleware = require('../../middleware/authMiddleware');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware.authenticateToken);

/**
 * @route   POST /api/automation/generate
 * @desc    Generate code from recording, test case, or manual steps
 * @access  Private
 */
router.post(
  '/generate',
  automationController.generateCode
);

/**
 * @route   POST /api/automation/record
 * @desc    Save automation recording
 * @access  Private
 */
router.post(
  '/record',
  automationController.saveRecording
);

/**
 * @route   GET /api/automation/story/:storyId
 * @desc    Get all recordings for a story
 * @access  Private
 */
router.get(
  '/story/:storyId',
  automationController.getRecordings
);

/**
 * @route   GET /api/automation/:recordingId
 * @desc    Get single recording
 * @access  Private
 */
router.get(
  '/:recordingId',
  automationController.getRecording
);

/**
 * @route   PUT /api/automation/:recordingId
 * @desc    Update recording
 * @access  Private
 */
router.put(
  '/:recordingId',
  automationController.updateRecording
);

/**
 * @route   DELETE /api/automation/:recordingId
 * @desc    Delete recording
 * @access  Private
 */
router.delete(
  '/:recordingId',
  automationController.deleteRecording
);

/**
 * @route   POST /api/automation/execute
 * @desc    Execute generated code
 * @access  Private
 */
router.post(
  '/execute',
  automationController.executeCode
);

/**
 * @route   POST /api/automation/fix
 * @desc    Fix code using MCP Healer
 * @access  Private
 */
router.post(
  '/fix',
  automationController.fixCode
);

// ============================================================================
// RECORDER ROUTES (Live Recording with Playwright)
// ============================================================================

/**
 * @route   POST /api/automation/recording/start
 * @desc    Start a new recording session
 * @access  Private
 */
router.post(
  '/recording/start',
  recorderController.startRecording
);

/**
 * @route   POST /api/automation/recording/stop
 * @desc    Stop recording session and return all steps
 * @access  Private
 */
router.post(
  '/recording/stop',
  recorderController.stopRecording
);

/**
 * @route   GET /api/automation/recording/steps/:sessionId
 * @desc    Get current recorded steps (live update)
 * @access  Private
 */
router.get(
  '/recording/steps/:sessionId',
  recorderController.getRecordedSteps
);

/**
 * @route   POST /api/automation/recording/execute-action
 * @desc    Execute action and record it
 * @access  Private
 */
router.post(
  '/recording/execute-action',
  recorderController.executeAction
);

/**
 * @route   POST /api/automation/recording/add-step
 * @desc    Add manual step to recording
 * @access  Private
 */
router.post(
  '/recording/add-step',
  recorderController.addStep
);

/**
 * @route   PUT /api/automation/recording/step
 * @desc    Update a recorded step
 * @access  Private
 */
router.put(
  '/recording/step',
  recorderController.updateStep
);

/**
 * @route   DELETE /api/automation/recording/step
 * @desc    Remove a recorded step
 * @access  Private
 */
router.delete(
  '/recording/step',
  recorderController.removeStep
);

/**
 * @route   POST /api/automation/recording/clear
 * @desc    Clear all recorded steps
 * @access  Private
 */
router.post(
  '/recording/clear',
  recorderController.clearSteps
);

/**
 * @route   POST /api/automation/recording/validate
 * @desc    Validate steps before generation
 * @access  Private
 */
router.post(
  '/recording/validate',
  recorderController.validateSteps
);

/**
 * @route   POST /api/automation/recording/generate-code
 * @desc    Generate code from recorded steps
 * @access  Private
 */
router.post(
  '/recording/generate-code',
  recorderController.generateCode
);

/**
 * @route   POST /api/automation/recording/heal
 * @desc    Heal execution errors using AI
 * @access  Private
 */
router.post(
  '/recording/heal',
  recorderController.healExecution
);

/**
 * @route   POST /api/automation/recording/export
 * @desc    Export recorded steps in various formats
 * @access  Private
 */
router.post(
  '/recording/export',
  recorderController.exportSteps
);

/**
 * @route   POST /api/automation/recording/execute-with-healing
 * @desc    Execute steps with automatic error healing
 * @access  Private
 */
router.post(
  '/recording/execute-with-healing',
  recorderController.executeWithHealing
);

module.exports = router;
