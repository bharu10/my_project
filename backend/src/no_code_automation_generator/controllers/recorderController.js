// src/no_code_automation_generator/controllers/recorderController.js
const playwrightRecorderService = require('../services/playwrightRecorderService');
const automationService = require('../services/automationService');
const recordingService = require('../services/recordingService');
const healerService = require('../services/healerService');
const exportService = require('../services/exportService');
const logger = require('../../utils/logger');
const { v4: uuidv4 } = require('uuid');

// Map to track active recording sessions
const activeSessions = new Map();

class RecorderController {
  /**
   * Start recording session
   * POST /api/automation/recording/start
   */
  async startRecording(req, res, next) {
    try {
      const sessionId = uuidv4();
      const userId = req.user.id;

      logger.info(`[${sessionId}] Starting recording session`, { userId });

      const result = await playwrightRecorderService.startRecording(sessionId);

      // Track active session
      activeSessions.set(sessionId, {
        userId,
        startedAt: new Date(),
        status: 'active'
      });

      logger.info(`[${sessionId}] Recording session started`);

      return res.status(200).json({
        success: true,
        data: {
          sessionId,
          ...result
        },
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Start recording error:', error);
      next(error);
    }
  }

  /**
   * Stop recording session and return all steps
   * POST /api/automation/recording/stop
   */
  async stopRecording(req, res, next) {
    try {
      const { sessionId } = req.body;
      const userId = req.user.id;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: { code: 'MISSING_SESSION', message: 'sessionId is required' }
        });
      }

      logger.info(`[${sessionId}] Stopping recording session`, { userId });

      const result = await playwrightRecorderService.stopRecording(sessionId);

      // Mark session as stopped but keep it for a bit (cleanup after 30 seconds)
      // This allows client to fetch steps after stopping
      const session = activeSessions.get(sessionId);
      if (session) {
        session.status = 'stopped';
        session.stoppedAt = new Date();
      }

      logger.info(`[${sessionId}] Recording session stopped`, { stepsCount: result.steps.length });

      return res.status(200).json({
        success: true,
        data: {
          sessionId,
          ...result
        },
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Stop recording error:', error);
      next(error);
    }
  }

  /**
   * Get current recorded steps (live update)
   * GET /api/automation/recording/steps/:sessionId
   */
  async getRecordedSteps(req, res, next) {
    try {
      const { sessionId } = req.params;
      const userId = req.user.id;

      logger.info(`[${sessionId}] Fetching recorded steps request`, { userId });

      // Get steps regardless of session status (session might be stopped but steps still available)
      const steps = playwrightRecorderService.getRecordedSteps(sessionId);

      logger.info(`[${sessionId}] Retrieved ${steps.length} steps`, { userId, stepSummary: steps.map(s => s.action) });

      return res.status(200).json({
        success: true,
        data: {
          sessionId,
          steps: steps || [],
          totalSteps: (steps || []).length
        },
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Get steps error:', { error: error.message, sessionId: req.params.sessionId });
      next(error);
    }
  }

  /**
   * Execute action and record it
   * POST /api/automation/recording/execute-action
   */
  async executeAction(req, res, next) {
    try {
      const { sessionId, action, selector, value, delay } = req.body;
      const userId = req.user.id;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: { code: 'MISSING_SESSION', message: 'sessionId is required' }
        });
      }

      if (!action || !selector) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_REQUEST', message: 'action and selector are required' }
        });
      }

      logger.info(`[${sessionId}] Executing action`, { action, selector, userId });

      const result = await playwrightRecorderService.recordAndExecute(sessionId, action, selector, value, {
        delay: delay || 0
      });

      logger.info(`[${sessionId}] Action executed and recorded`);

      return res.status(200).json({
        success: true,
        data: {
          sessionId,
          ...result,
          allSteps: playwrightRecorderService.getRecordedSteps(sessionId)
        },
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Execute action error:', error);
      next(error);
    }
  }

  /**
   * Add manual step
   * POST /api/automation/recording/add-step
   */
  async addStep(req, res, next) {
    try {
      const { sessionId, action, selector, value, delay } = req.body;
      const userId = req.user.id;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: { code: 'MISSING_SESSION', message: 'sessionId is required' }
        });
      }

      if (!action) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_REQUEST', message: 'action is required' }
        });
      }

      logger.info(`[${sessionId}] Adding manual step`, { action, selector, userId });

      const result = await playwrightRecorderService.addManualStep(
        sessionId,
        action,
        selector || '',
        value || null,
        delay || 0
      );

      logger.info(`[${sessionId}] Manual step added`);

      return res.status(201).json({
        success: true,
        data: {
          sessionId,
          ...result,
          allSteps: playwrightRecorderService.getRecordedSteps(sessionId)
        },
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Add step error:', error);
      next(error);
    }
  }

  /**
   * Update a recorded step
   * PUT /api/automation/recording/step/:stepId
   */
  async updateStep(req, res, next) {
    try {
      const { sessionId, stepId, action, selector, value, delay } = req.body;
      const userId = req.user.id;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: { code: 'MISSING_SESSION', message: 'sessionId is required' }
        });
      }

      logger.info(`[${sessionId}] Updating step`, { stepId, userId });

      const updates = {};
      if (action !== undefined) updates.action = action;
      if (selector !== undefined) updates.selector = selector;
      if (value !== undefined) updates.value = value;
      if (delay !== undefined) updates.delay = delay;

      const result = playwrightRecorderService.updateStep(sessionId, stepId, updates);

      logger.info(`[${sessionId}] Step updated`);

      return res.status(200).json({
        success: true,
        data: {
          sessionId,
          updatedStep: result,
          allSteps: playwrightRecorderService.getRecordedSteps(sessionId)
        },
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Update step error:', error);
      next(error);
    }
  }

  /**
   * Remove a recorded step
   * DELETE /api/automation/recording/step/:stepId
   */
  async removeStep(req, res, next) {
    try {
      const { sessionId, stepId } = req.body;
      const userId = req.user.id;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: { code: 'MISSING_SESSION', message: 'sessionId is required' }
        });
      }

      logger.info(`[${sessionId}] Removing step`, { stepId, userId });

      const result = playwrightRecorderService.removeStep(sessionId, stepId);

      logger.info(`[${sessionId}] Step removed`);

      return res.status(200).json({
        success: true,
        data: {
          sessionId,
          ...result,
          allSteps: playwrightRecorderService.getRecordedSteps(sessionId)
        },
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Remove step error:', error);
      next(error);
    }
  }

  /**
   * Clear all recorded steps
   * POST /api/automation/recording/clear
   */
  async clearSteps(req, res, next) {
    try {
      const { sessionId } = req.body;
      const userId = req.user.id;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: { code: 'MISSING_SESSION', message: 'sessionId is required' }
        });
      }

      logger.info(`[${sessionId}] Clearing all steps`, { userId });

      const result = playwrightRecorderService.clearSteps(sessionId);

      logger.info(`[${sessionId}] Steps cleared`);

      return res.status(200).json({
        success: true,
        data: {
          sessionId,
          ...result
        },
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Clear steps error:', error);
      next(error);
    }
  }

  /**
   * Validate steps before generation
   * POST /api/automation/recording/validate
   */
  async validateSteps(req, res, next) {
    try {
      const { sessionId } = req.body;
      const userId = req.user.id;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: { code: 'MISSING_SESSION', message: 'sessionId is required' }
        });
      }

      logger.info(`[${sessionId}] Validating steps`, { userId });

      const validation = playwrightRecorderService.validateSteps(sessionId);

      logger.info(`[${sessionId}] Validation complete`, { valid: validation.valid });

      return res.status(200).json({
        success: true,
        data: {
          sessionId,
          ...validation
        },
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Validate steps error:', error);
      next(error);
    }
  }

  /**
   * Generate code from recorded steps
   * POST /api/automation/recording/generate-code
   */
  async generateCode(req, res, next) {
    try {
      const { sessionId, language = 'javascript', framework = 'playwright', recordingName } = req.body;
      const userId = req.user.id;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: { code: 'MISSING_SESSION', message: 'sessionId is required' }
        });
      }

      logger.info(`[${sessionId}] Generating code from recording`, { language, framework, userId });

      // Validate steps first
      const validation = playwrightRecorderService.validateSteps(sessionId);
      
      // Allow generation even with warnings (0 steps), but reject with critical errors
      if (!validation.valid && validation.errors.length > 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_STEPS',
            message: 'Recording has validation errors',
            errors: validation.errors,
            warnings: validation.warnings || []
          }
        });
      }

      // Get steps
      const steps = playwrightRecorderService.getRecordedSteps(sessionId);
      const recordingData = {
        name: recordingName || `recording-${Date.now()}`,
        steps: steps.map(s => ({
          action: s.action,
          selector: s.selector,
          value: s.value,
          delay: s.delay,
          timestamp: s.timestamp
        }))
      };

      // Generate code
      const generatedCode = await automationService.generateFromRecording(recordingData, language, framework);

      logger.info(`[${sessionId}] Code generated`, { codeLength: generatedCode.code.length, stepsCount: steps.length });

      return res.status(200).json({
        success: true,
        data: {
          sessionId,
          generatedCode: generatedCode.code,
          metadata: generatedCode.metadata,
          steps: steps
        },
        warnings: validation.warnings || [],
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Generate code error:', error);
      next(error);
    }
  }

  /**
   * Heal execution errors using AI
   * POST /api/automation/recording/heal
   */
  async healExecution(req, res, next) {
    try {
      const { sessionId, error, steps, failedStepIndex, language, framework } = req.body;
      const userId = req.user.id;

      if (!sessionId || !error || !steps || failedStepIndex === undefined) {
        return res.status(400).json({
          success: false,
          error: { code: 'MISSING_PARAMETERS', message: 'sessionId, error, steps, and failedStepIndex are required' }
        });
      }

      logger.info(`[${sessionId}] Healing execution error`, { failedStepIndex, userId });

      const healingResult = await healerService.healExecutionError(
        error,
        steps,
        failedStepIndex,
        language,
        framework
      );

      logger.info(`[${sessionId}] Healing ${healingResult.healed ? 'successful' : 'failed'}`);

      return res.status(200).json({
        success: true,
        data: healingResult,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Heal execution error:', error);
      next(error);
    }
  }

  /**
   * Export recorded steps in various formats
   * POST /api/automation/recording/export
   */
  async exportSteps(req, res, next) {
    try {
      const { sessionId, format, options = {} } = req.body;
      const userId = req.user.id;

      if (!sessionId || !format) {
        return res.status(400).json({
          success: false,
          error: { code: 'MISSING_PARAMETERS', message: 'sessionId and format are required' }
        });
      }

      logger.info(`[${sessionId}] Exporting steps`, { format, userId });

      // Get steps
      const steps = playwrightRecorderService.getRecordedSteps(sessionId);

      if (steps.length === 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'NO_STEPS', message: 'No steps to export' }
        });
      }

      // Validate export options
      const validation = exportService.validateExportOptions(format, options);
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_OPTIONS',
            message: `Missing required options: ${validation.missing.join(', ')}`
          }
        });
      }

      const exportResult = await exportService.exportSteps(steps, format, options);

      logger.info(`[${sessionId}] Export completed`, { format, filename: exportResult.filename });

      return res.status(200).json({
        success: true,
        data: exportResult,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Export steps error:', error);
      next(error);
    }
  }

  /**
   * Execute steps with automatic error healing
   * POST /api/automation/recording/execute-with-healing
   */
  async executeWithHealing(req, res, next) {
    try {
      const { sessionId, language, framework, maxRetries = 3 } = req.body;
      const userId = req.user.id;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: { code: 'MISSING_SESSION', message: 'sessionId is required' }
        });
      }

      logger.info(`[${sessionId}] Executing with healing`, { language, framework, maxRetries, userId });

      const steps = playwrightRecorderService.getRecordedSteps(sessionId);

      if (steps.length === 0) {
        return res.status(400).json({
          success: false,
          error: { code: 'NO_STEPS', message: 'No steps to execute' }
        });
      }

      let currentSteps = [...steps];
      let executionResults = [];
      let healingAttempts = 0;
      let finalSuccess = false;

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        logger.info(`[${sessionId}] Execution attempt ${attempt}/${maxRetries}`);

        try {
          // Execute current steps
          const result = await automationService.executeGeneratedCode(
            currentSteps,
            language,
            framework
          );

          executionResults.push({
            attempt,
            success: true,
            result,
            steps: currentSteps.length
          });

          finalSuccess = true;
          break;

        } catch (executionError) {
          logger.warn(`[${sessionId}] Execution attempt ${attempt} failed:`, executionError.message);

          executionResults.push({
            attempt,
            success: false,
            error: executionError.message,
            steps: currentSteps.length
          });

          // Try to heal the error
          if (attempt < maxRetries) {
            try {
              const failedStepIndex = this._findFailedStepIndex(executionError, currentSteps);
              const healingResult = await healerService.healExecutionError(
                executionError,
                currentSteps,
                failedStepIndex,
                language,
                framework
              );

              if (healingResult.healed) {
                currentSteps = healingResult.fixedSteps;
                healingAttempts++;
                logger.info(`[${sessionId}] Healing successful, retrying with fixed steps`);
              } else {
                logger.warn(`[${sessionId}] Healing failed, stopping retries`);
                break;
              }
            } catch (healingError) {
              logger.error(`[${sessionId}] Healing error:`, healingError);
              break;
            }
          }
        }
      }

      const finalResult = {
        success: finalSuccess,
        attempts: executionResults.length,
        healingAttempts,
        results: executionResults,
        finalSteps: currentSteps,
        summary: {
          totalAttempts: executionResults.length,
          successfulAttempts: executionResults.filter(r => r.success).length,
          healingUsed: healingAttempts > 0,
          finalStepCount: currentSteps.length
        }
      };

      logger.info(`[${sessionId}] Execution with healing completed`, {
        success: finalSuccess,
        attempts: executionResults.length,
        healingAttempts
      });

      return res.status(200).json({
        success: true,
        data: finalResult,
        meta: {
          requestId: req.requestId,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Execute with healing error:', error);
      next(error);
    }
  }

  /**
   * Find the index of the failed step from error message
   */
  _findFailedStepIndex(error, steps) {
    // Simple heuristic: look for step information in error message
    const errorMessage = error.message.toLowerCase();

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      if (step.selector && errorMessage.includes(step.selector.toLowerCase())) {
        return i;
      }
      if (step.value && errorMessage.includes(step.value.toLowerCase())) {
        return i;
      }
    }

    // Default to first step if can't determine
    return 0;
  }
}

module.exports = new RecorderController();
