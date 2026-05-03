// src/no_code_automation_generator/services/healerService.js
const logger = require('../../utils/logger');
const llmService = require('../../services/llmService');

class HealerService {
  constructor() {
    this.maxRetries = 3;
    this.healingStrategies = {
      selector_not_found: this._healSelectorNotFound.bind(this),
      element_not_visible: this._healElementNotVisible.bind(this),
      element_not_clickable: this._healElementNotClickable.bind(this),
      timeout_error: this._healTimeoutError.bind(this),
      navigation_error: this._healNavigationError.bind(this),
      form_validation_error: this._healFormValidationError.bind(this)
    };
  }

  /**
   * Main healing function that analyzes errors and applies fixes
   */
  async healExecutionError(error, steps, failedStepIndex, language, framework) {
    try {
      logger.info('Starting error healing process', {
        error: error.message,
        failedStepIndex,
        language,
        framework
      });

      const errorAnalysis = await this._analyzeError(error, steps[failedStepIndex]);
      const healingStrategy = this.healingStrategies[errorAnalysis.category];

      if (!healingStrategy) {
        logger.warn('No healing strategy found for error category:', errorAnalysis.category);
        return {
          healed: false,
          reason: `No healing strategy available for ${errorAnalysis.category}`,
          suggestions: errorAnalysis.suggestions
        };
      }

      const healingResult = await healingStrategy(errorAnalysis, steps, failedStepIndex);

      if (healingResult.success) {
        logger.info('Error healing successful', { strategy: errorAnalysis.category });
        return {
          healed: true,
          fixedSteps: healingResult.fixedSteps,
          explanation: healingResult.explanation,
          confidence: healingResult.confidence
        };
      } else {
        logger.warn('Error healing failed', { strategy: errorAnalysis.category });
        return {
          healed: false,
          reason: healingResult.reason,
          suggestions: errorAnalysis.suggestions
        };
      }
    } catch (healingError) {
      logger.error('Error during healing process:', healingError);
      return {
        healed: false,
        reason: `Healing process failed: ${healingError.message}`,
        suggestions: ['Manual code review required', 'Check element selectors', 'Verify page state']
      };
    }
  }

  /**
   * Analyze error to categorize and understand the issue
   */
  async _analyzeError(error, failedStep) {
    const errorMessage = error.message.toLowerCase();
    const stepAction = failedStep.action.toLowerCase();

    let category = 'unknown_error';
    let suggestions = [];

    // Categorize the error
    if (errorMessage.includes('selector') && errorMessage.includes('not found')) {
      category = 'selector_not_found';
      suggestions = [
        'Check if element selector is correct',
        'Verify element is not dynamically generated',
        'Try using data-testid or aria-label attributes',
        'Use more robust selectors like [role="button"]'
      ];
    } else if (errorMessage.includes('not visible') || errorMessage.includes('hidden')) {
      category = 'element_not_visible';
      suggestions = [
        'Wait for element to become visible',
        'Check if element is behind another element',
        'Scroll element into view before interaction',
        'Verify element is not collapsed or minimized'
      ];
    } else if (errorMessage.includes('not clickable') || errorMessage.includes('not enabled')) {
      category = 'element_not_clickable';
      suggestions = [
        'Wait for element to be enabled',
        'Check if element is obscured by another element',
        'Try clicking parent element if child is not clickable',
        'Verify element state (disabled, readonly, etc.)'
      ];
    } else if (errorMessage.includes('timeout') || errorMessage.includes('waiting')) {
      category = 'timeout_error';
      suggestions = [
        'Increase timeout duration',
        'Wait for page to fully load',
        'Check network connectivity',
        'Verify element appears within expected time'
      ];
    } else if (errorMessage.includes('navigation') || errorMessage.includes('net::')) {
      category = 'navigation_error';
      suggestions = [
        'Check URL validity',
        'Wait for page load completion',
        'Handle authentication if required',
        'Verify network connectivity'
      ];
    } else if (errorMessage.includes('validation') || errorMessage.includes('invalid')) {
      category = 'form_validation_error';
      suggestions = [
        'Check input format requirements',
        'Verify required fields are filled',
        'Handle form validation messages',
        'Clear fields before input'
      ];
    }

    // Use LLM for deeper analysis if available
    try {
      const llmAnalysis = await this._getLLMAnalysis(error, failedStep);
      if (llmAnalysis.category !== 'unknown_error') {
        category = llmAnalysis.category;
        suggestions = [...suggestions, ...llmAnalysis.suggestions];
      }
    } catch (llmError) {
      logger.warn('LLM analysis failed, using rule-based analysis:', llmError.message);
    }

    return {
      category,
      suggestions: [...new Set(suggestions)], // Remove duplicates
      errorMessage,
      stepAction,
      elementInfo: failedStep.elementInfo
    };
  }

  /**
   * Use LLM for intelligent error analysis
   */
  async _getLLMAnalysis(error, step) {
    try {
      const prompt = `Analyze this automation error and suggest fixes:

Error: ${error.message}

Failed Step: ${JSON.stringify(step, null, 2)}

Please categorize the error and provide specific suggestions for fixing it. Respond in JSON format:
{
  "category": "selector_not_found|element_not_visible|element_not_clickable|timeout_error|navigation_error|form_validation_error|unknown_error",
  "suggestions": ["suggestion1", "suggestion2", ...],
  "confidence": 0.0-1.0
}`;

      const response = await llmService.generateResponse(prompt, {
        temperature: 0.3,
        maxTokens: 500
      });

      const analysis = JSON.parse(response);
      return analysis;
    } catch (error) {
      logger.warn('LLM analysis parsing failed:', error.message);
      return { category: 'unknown_error', suggestions: [], confidence: 0.0 };
    }
  }

  /**
   * Healing strategy: Fix selector not found errors
   */
  async _healSelectorNotFound(errorAnalysis, steps, failedStepIndex) {
    const failedStep = steps[failedStepIndex];

    // Try alternative selectors based on element info
    const alternatives = this._generateAlternativeSelectors(failedStep.elementInfo);

    for (const altSelector of alternatives) {
      try {
        // Test if alternative selector works (this would need browser context)
        const testResult = await this._testSelectorInBrowser(altSelector);

        if (testResult.found) {
          const fixedSteps = [...steps];
          fixedSteps[failedStepIndex] = {
            ...failedStep,
            selector: altSelector,
            healed: true,
            healingReason: 'Alternative selector found'
          };

          return {
            success: true,
            fixedSteps,
            explanation: `Changed selector from "${failedStep.selector}" to "${altSelector}"`,
            confidence: 0.8
          };
        }
      } catch (testError) {
        logger.debug('Alternative selector test failed:', testError.message);
      }
    }

    return {
      success: false,
      reason: 'No working alternative selectors found',
      suggestions: errorAnalysis.suggestions
    };
  }

  /**
   * Healing strategy: Fix element not visible errors
   */
  async _healElementNotVisible(errorAnalysis, steps, failedStepIndex) {
    const failedStep = steps[failedStepIndex];
    const fixedSteps = [...steps];

    // Add wait step before the failed step
    const waitStep = {
      id: `heal-wait-${Date.now()}`,
      action: 'waitfor',
      selector: failedStep.selector,
      value: null,
      delay: 0,
      timestamp: new Date().toISOString(),
      manual: false,
      elementInfo: null,
      healed: true,
      healingReason: 'Added wait for element visibility'
    };

    fixedSteps.splice(failedStepIndex, 0, waitStep);

    return {
      success: true,
      fixedSteps,
      explanation: 'Added wait step before interaction to ensure element is visible',
      confidence: 0.9
    };
  }

  /**
   * Healing strategy: Fix element not clickable errors
   */
  async _healElementNotClickable(errorAnalysis, steps, failedStepIndex) {
    const failedStep = steps[failedStepIndex];
    const fixedSteps = [...steps];

    // Add scroll into view step before click
    const scrollStep = {
      id: `heal-scroll-${Date.now()}`,
      action: 'scroll',
      selector: failedStep.selector,
      value: null,
      delay: 0,
      timestamp: new Date().toISOString(),
      manual: false,
      elementInfo: null,
      healed: true,
      healingReason: 'Added scroll to make element clickable'
    };

    fixedSteps.splice(failedStepIndex, 0, scrollStep);

    return {
      success: true,
      fixedSteps,
      explanation: 'Added scroll step to bring element into view before clicking',
      confidence: 0.85
    };
  }

  /**
   * Healing strategy: Fix timeout errors
   */
  async _healTimeoutError(errorAnalysis, steps, failedStepIndex) {
    const failedStep = steps[failedStepIndex];
    const fixedSteps = [...steps];

    // Increase delay for the step
    fixedSteps[failedStepIndex] = {
      ...failedStep,
      delay: (failedStep.delay || 0) + 2000, // Add 2 seconds
      healed: true,
      healingReason: 'Increased delay to handle timing issues'
    };

    return {
      success: true,
      fixedSteps,
      explanation: 'Increased step delay to handle timing issues',
      confidence: 0.7
    };
  }

  /**
   * Healing strategy: Fix navigation errors
   */
  async _healNavigationError(errorAnalysis, steps, failedStepIndex) {
    const failedStep = steps[failedStepIndex];
    const fixedSteps = [...steps];

    // Add wait for network idle after navigation
    const waitStep = {
      id: `heal-network-wait-${Date.now()}`,
      action: 'waitfor',
      selector: 'body',
      value: null,
      delay: 0,
      timestamp: new Date().toISOString(),
      manual: false,
      elementInfo: null,
      healed: true,
      healingReason: 'Added wait for page load after navigation'
    };

    fixedSteps.splice(failedStepIndex + 1, 0, waitStep);

    return {
      success: true,
      fixedSteps,
      explanation: 'Added wait step after navigation to ensure page is fully loaded',
      confidence: 0.8
    };
  }

  /**
   * Healing strategy: Fix form validation errors
   */
  async _healFormValidationError(errorAnalysis, steps, failedStepIndex) {
    const failedStep = steps[failedStepIndex];
    const fixedSteps = [...steps];

    // Add clear step before fill
    const clearStep = {
      id: `heal-clear-${Date.now()}`,
      action: 'clear',
      selector: failedStep.selector,
      value: null,
      delay: 0,
      timestamp: new Date().toISOString(),
      manual: false,
      elementInfo: null,
      healed: true,
      healingReason: 'Added clear step before form input'
    };

    fixedSteps.splice(failedStepIndex, 0, clearStep);

    return {
      success: true,
      fixedSteps,
      explanation: 'Added clear step before form input to handle validation issues',
      confidence: 0.75
    };
  }

  /**
   * Generate alternative selectors for an element
   */
  _generateAlternativeSelectors(elementInfo) {
    if (!elementInfo) return [];

    const alternatives = [];

    // Based on accessibility info
    if (elementInfo.accessibleName) {
      alternatives.push(`[aria-label="${elementInfo.accessibleName}"]`);
      alternatives.push(`[aria-labelledby="${elementInfo.accessibleName}"]`);
    }

    if (elementInfo.role) {
      if (elementInfo.accessibleName) {
        alternatives.push(`${elementInfo.role}[aria-label="${elementInfo.accessibleName}"]`);
      }
      alternatives.push(`${elementInfo.role}`);
    }

    // Based on text content
    if (elementInfo.text && elementInfo.text.length > 0) {
      alternatives.push(`text="${elementInfo.text}"`);
      alternatives.push(`:has-text("${elementInfo.text}")`);
    }

    // Based on tag and type
    if (elementInfo.tag === 'input' && elementInfo.type) {
      alternatives.push(`${elementInfo.tag}[type="${elementInfo.type}"]`);
    }

    // XPath alternatives
    if (elementInfo.xpath) {
      alternatives.push(elementInfo.xpath);
    }

    return [...new Set(alternatives)]; // Remove duplicates
  }

  /**
   * Test selector in browser context (mock implementation)
   */
  async _testSelectorInBrowser(selector) {
    // This would need actual browser context to test selectors
    // For now, return mock result
    return {
      found: Math.random() > 0.5, // Random for testing
      element: null
    };
  }

  /**
   * Get healing statistics and suggestions
   */
  getHealingStats() {
    return {
      strategies: Object.keys(this.healingStrategies),
      maxRetries: this.maxRetries,
      supportedErrorTypes: [
        'selector_not_found',
        'element_not_visible',
        'element_not_clickable',
        'timeout_error',
        'navigation_error',
        'form_validation_error'
      ]
    };
  }
}

module.exports = new HealerService();