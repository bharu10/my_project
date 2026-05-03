// src/no_code_automation_generator/services/playwrightRecorderService.js
const logger = require('../../utils/logger');
let chromium = null;

try {
  chromium = require('playwright').chromium;
} catch (e) {
  logger.warn('⚠️ Playwright not installed. Browser recording will use mock mode.');
  logger.warn('To enable real browser recording, run: npm install playwright');
}

class PlaywrightRecorderService {
  constructor() {
    // Session-based storage: Map<sessionId, sessionData>
    this.sessions = new Map();
    this.playwrightAvailable = !!chromium;
    this.mockMode = !chromium;
    this.mcpAvailable = true; // MCP tools are available through the agent
  }

  /**
   * Get or create session data
   */
  _getSession(sessionId) {
    if (!this.sessions.has(sessionId)) {
      this.sessions.set(sessionId, {
        browser: null,
        page: null,
        recordingActive: false,
        recordedSteps: [],
        clientId: sessionId,
        mockMode: this.mockMode,
        createdAt: new Date()
      });
    }
    return this.sessions.get(sessionId);
  }

  /**
   * Enhanced element capture using MCP accessibility tools
   */
  async captureElementWithMCP(sessionId, action, elementRef = null) {
    try {
      const session = this._getSession(sessionId);
      if (!session.page) {
        throw new Error('No active browser session');
      }

      logger.info('Capturing element with MCP', { sessionId, action, elementRef });

      // Use MCP browser evaluate to get accessibility information
      const elementInfo = await this._getElementAccessibilityInfo(session.page, elementRef);

      const step = {
        id: `step-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        action,
        selector: elementInfo.selector,
        value: null,
        delay: 0,
        timestamp: new Date().toISOString(),
        manual: false,
        elementInfo: {
          tag: elementInfo.tagName,
          text: elementInfo.text,
          role: elementInfo.role,
          accessibleName: elementInfo.accessibleName,
          accessibleDescription: elementInfo.accessibleDescription,
          visible: elementInfo.visible,
          clickable: elementInfo.clickable,
          focusable: elementInfo.focusable
        }
      };

      session.recordedSteps.push(step);
      logger.info('Element captured with MCP', { sessionId, action, selector: elementInfo.selector });

      return step;
    } catch (error) {
      logger.error('MCP element capture error:', error);
      throw error;
    }
  }

  /**
   * Get comprehensive element information using accessibility APIs
   */
  async _getElementAccessibilityInfo(page, elementRef = null) {
    try {
      // Use MCP browser evaluate tool to get detailed element info
      const script = elementRef ?
        `async () => {
          const element = ${elementRef};
          if (!element) return null;

          const rect = element.getBoundingClientRect();
          const computedStyle = window.getComputedStyle(element);

          return {
            tagName: element.tagName.toLowerCase(),
            text: element.textContent?.substring(0, 100) || '',
            value: element.value || null,
            type: element.type || null,
            role: element.getAttribute('role') || element.tagName.toLowerCase(),
            accessibleName: element.getAttribute('aria-label') ||
                          element.getAttribute('aria-labelledby') ||
                          element.textContent?.trim() || '',
            accessibleDescription: element.getAttribute('aria-describedby') || '',
            visible: rect.width > 0 && rect.height > 0 && computedStyle.visibility !== 'hidden',
            clickable: element.click && computedStyle.cursor === 'pointer',
            focusable: element.tabIndex >= 0 || element.tagName === 'BUTTON' || element.tagName === 'INPUT',
            selector: element.id ? '#' + element.id :
                     element.className ? '.' + element.className.split(' ').join('.') :
                     element.tagName.toLowerCase() + (element.name ? '[name="' + element.name + '"]' : ''),
            xpath: getXPath(element),
            cssSelector: getCSSSelector(element),
            boundingRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
          };
        }` :
        `async () => {
          // Get the currently focused or hovered element
          const element = document.activeElement || document.querySelector(':hover') || document.body;
          const rect = element.getBoundingClientRect();
          const computedStyle = window.getComputedStyle(element);

          return {
            tagName: element.tagName.toLowerCase(),
            text: element.textContent?.substring(0, 100) || '',
            value: element.value || null,
            type: element.type || null,
            role: element.getAttribute('role') || element.tagName.toLowerCase(),
            accessibleName: element.getAttribute('aria-label') ||
                          element.getAttribute('aria-labelledby') ||
                          element.textContent?.trim() || '',
            accessibleDescription: element.getAttribute('aria-describedby') || '',
            visible: rect.width > 0 && rect.height > 0 && computedStyle.visibility !== 'hidden',
            clickable: element.click && computedStyle.cursor === 'pointer',
            focusable: element.tabIndex >= 0 || element.tagName === 'BUTTON' || element.tagName === 'INPUT',
            selector: element.id ? '#' + element.id :
                     element.className ? '.' + element.className.split(' ').join('.') :
                     element.tagName.toLowerCase(),
            xpath: getXPath(element),
            cssSelector: getCSSSelector(element),
            boundingRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
          };
        }`;

      const result = await page.evaluate(script);
      return result;
    } catch (error) {
      logger.warn('Failed to get accessibility info, using fallback:', error.message);
      return {
        tagName: 'unknown',
        text: '',
        selector: elementRef || 'body',
        role: 'unknown',
        accessibleName: '',
        accessibleDescription: '',
        visible: true,
        clickable: false,
        focusable: false
      };
    }
  }

  /**
   * Start recording - launches browser and begins capturing interactions
   * Returns a session ID for tracking
   */
  async startRecording(sessionId) {
    try {
      logger.info('Starting recording', { sessionId, mode: this.mockMode ? 'mock' : 'browser' });

      const session = this._getSession(sessionId);
      session.recordingActive = false; // Don't start polling yet
      session.recordedSteps = [];

      if (this.playwrightAvailable) {
        // Launch browser in headed mode so user can see and interact
        try {
          session.browser = await chromium.launch({ headless: false });
          session.page = await session.browser.newPage();
          
          logger.info('Browser instance created', { sessionId });

          // Setup listeners BEFORE navigating
          await this.setupInteractionListeners(sessionId);
          
          logger.info('Interaction listeners setup complete', { sessionId });

          // Navigate to a blank page
          await session.page.goto('about:blank');
          
          logger.info('Browser navigated to about:blank', { sessionId });

          // NOW start recording
          session.recordingActive = true;
          
          logger.info('Browser recording started successfully', { sessionId });
        } catch (browserError) {
          logger.warn('Failed to launch Playwright browser, using mock mode', { error: browserError.message, sessionId });
          session.mockMode = true;
          session.recordingActive = false;
          // Continue in mock mode - user can add steps manually
        }
      } else {
        logger.warn('Playwright not available, recording in mock mode', { sessionId });
        session.mockMode = true;
      }

      return {
        status: 'recording_started',
        sessionId,
        mode: session.mockMode ? 'mock' : 'browser',
        message: session.mockMode 
          ? 'Recording started in mock mode. Playwright not available. Add steps manually or install Playwright.'
          : 'Browser opened. Interact with it to record steps.'
      };
    } catch (error) {
      logger.error('Recording start error:', { error: error.message, sessionId });
      throw {
        code: 'RECORDING_ERROR',
        message: `Failed to start recording: ${error.message}`,
        statusCode: 500
      };
    }
  }

  /**
   * Setup interaction listeners to capture user actions
   * Injects auto-capture script that records clicks, form inputs, navigation, etc.
   */
  async setupInteractionListeners(sessionId) {
    try {
      const session = this._getSession(sessionId);
      if (!session.page) {
        logger.warn('No page available for setting up listeners', { sessionId });
        return;
      }

      logger.info('Setting up interaction listeners', { sessionId });

      // Inject enhanced auto-capture script with accessibility support
      await session.page.addInitScript(() => {
        window.__recordedSteps = [];
        window.__elementCache = new Map();

        // Enhanced selector generation with accessibility
        function getEnhancedSelector(element) {
          if (!element) return null;

          if (element.getAttribute('data-testid')) {
            return `[data-testid="${element.getAttribute('data-testid')}"]`;
          }

          if (element.getAttribute('aria-label')) {
            return `[aria-label="${element.getAttribute('aria-label')}"]`;
          }

          if (element.id) {
            return `#${CSS.escape(element.id)}`;
          }

          if (element.name) {
            return `${element.tagName.toLowerCase()}[name="${CSS.escape(element.name)}"]`;
          }

          const classes = Array.from(element.classList || [])
            .filter(c => c && !c.startsWith('_') && c.length > 2)
            .slice(0, 2)
            .map(c => `.${CSS.escape(c)}`);
          if (classes.length > 0) {
            return `${element.tagName.toLowerCase()}${classes.join('')}`;
          }

          // Fallback to a stable CSS selector if no accessible attributes are present
          const cssSelector = getCSSSelector(element);
          if (cssSelector) {
            return cssSelector;
          }

          // Generate XPath as last resort for debug/info
          return getXPath(element);
        }

        function getCSSSelector(element) {
          if (!element || element.nodeType !== 1) return null;

          if (element.id) {
            return `#${CSS.escape(element.id)}`;
          }

          const testId = element.getAttribute('data-testid');
          if (testId) {
            return `[data-testid="${CSS.escape(testId)}"]`;
          }

          const classes = Array.from(element.classList || [])
            .filter(c => c && !c.startsWith('_') && c.length > 2)
            .slice(0, 3)
            .map(c => `.${CSS.escape(c)}`);

          let selector = element.tagName.toLowerCase();
          if (classes.length) {
            selector += classes.join('');
          }

          if (element.name) {
            selector += `[name="${CSS.escape(element.name)}"]`;
          }

          const parent = element.parentElement;
          if (parent && parent !== document.documentElement && parent !== document.body) {
            const siblings = Array.from(parent.children).filter(child => child.tagName === element.tagName);
            if (siblings.length > 1) {
              const index = siblings.indexOf(element) + 1;
              selector = `${getCSSSelector(parent)} > ${element.tagName.toLowerCase()}:nth-of-type(${index})`;
            } else {
              selector = `${getCSSSelector(parent)} > ${selector}`;
            }
          }

          return selector;
        }

        function getXPath(element) {
          if (element.id !== '')
            return `//*[@id="${element.id}"]`;
          if (element === document.body)
            return "//" + element.tagName.toLowerCase();

          var ix = 0;
          var siblings = element.parentNode.childNodes;
          for (var i = 0; i < siblings.length; i++) {
            var sibling = siblings[i];
            if (sibling === element)
              return getXPath(element.parentNode) + "/" + element.tagName.toLowerCase() + "[" + (ix + 1) + "]";
            if (sibling.nodeType === 1 && sibling.tagName.toLowerCase() === element.tagName.toLowerCase())
              ix++;
          }
        }

        // Enhanced element information capture
        function captureElementInfo(element, action) {
          const rect = element.getBoundingClientRect();
          const computedStyle = window.getComputedStyle(element);

          return {
            tag: element.tagName.toLowerCase(),
            text: element.textContent?.substring(0, 100) || '',
            value: element.value || null,
            type: element.type || null,
            role: element.getAttribute('role') || element.tagName.toLowerCase(),
            accessibleName: element.getAttribute('aria-label') ||
                          element.getAttribute('aria-labelledby') ||
                          element.textContent?.trim() || '',
            accessibleDescription: element.getAttribute('aria-describedby') || '',
            visible: rect.width > 0 && rect.height > 0 && computedStyle.visibility !== 'hidden',
            clickable: element.click && computedStyle.cursor === 'pointer',
            focusable: element.tabIndex >= 0 || element.tagName === 'BUTTON' || element.tagName === 'INPUT',
            selector: getEnhancedSelector(element),
            xpath: getXPath(element),
            boundingRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
            timestamp: Date.now()
          };
        }

        function getInteractiveElement(target) {
          if (!target || !target.closest) return target;
          return target.closest('button, a, input, textarea, select, [data-testid], [aria-label], [role], [id]') || target;
        }

        // Capture clicks with enhanced info
        document.addEventListener('click', (e) => {
          const target = getInteractiveElement(e.target);
          const elementInfo = captureElementInfo(target, 'click');

          if (elementInfo.selector) {
            window.__recordedSteps.push({
              action: 'click',
              selector: elementInfo.selector,
              value: null,
              elementInfo,
              timestamp: elementInfo.timestamp
            });
            console.log('[MCP RECORDER] Click captured:', elementInfo.selector, elementInfo.accessibleName);
          }
        }, true);

        // Capture form inputs with enhanced info
        document.addEventListener('change', (e) => {
          const target = getInteractiveElement(e.target);
          if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
            const elementInfo = captureElementInfo(target, 'fill');
            const value = target.value;

            if (elementInfo.selector) {
              window.__recordedSteps.push({
                action: target.tagName === 'SELECT' ? 'select' : 'fill',
                selector: elementInfo.selector,
                value,
                elementInfo,
                timestamp: elementInfo.timestamp
              });
              console.log('[MCP RECORDER] Input captured:', elementInfo.selector, value);
            }
          }
        }, true);

        // Capture navigation
        const originalLocation = window.location.href;
        window.addEventListener('hashchange', () => {
          window.__recordedSteps.push({
            action: 'goto',
            selector: null,
            value: window.location.href,
            elementInfo: null,
            timestamp: Date.now()
          });
          console.log('[MCP RECORDER] Navigation captured:', window.location.href);
        });

        // Make functions accessible
        window.getRecordedSteps = function() {
          return window.__recordedSteps;
        };

        window.getElementInfo = function(selector) {
          const element = document.querySelector(selector);
          return element ? captureElementInfo(element, 'inspect') : null;
        };
      });

      logger.info('Script injection complete', { sessionId });

      // Capture navigation via page events
      await session.page.on('framenavigated', async () => {
        try {
          const url = session.page.url();
          logger.info('Page navigation detected', { sessionId, url });
          
          // Don't add duplicate goto steps from polling
          const isoTimestamp = new Date().toISOString();
          const exists = session.recordedSteps.some(s => 
            s.action === 'goto' && s.value === url && 
            (new Date(s.timestamp).getTime() - new Date(isoTimestamp).getTime()) < 1000 // Within 1 second
          );
          
          if (!exists) {
            const step = {
              id: `step-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              action: 'goto',
              selector: null,
              value: url,
              delay: 0,
              timestamp: isoTimestamp,
              manual: false,
              elementInfo: null
            };
            session.recordedSteps.push(step);
            logger.info('Navigation step recorded', { sessionId, url, totalSteps: session.recordedSteps.length });
          }
        } catch (err) {
          logger.warn('Error recording navigation:', { err: err.message, sessionId });
        }
      });

      // Periodically fetch steps from the page
      const pollInterval = setInterval(async () => {
        if (!session.recordingActive) {
          clearInterval(pollInterval);
          logger.info('Polling stopped - recording no longer active', { sessionId });
          return;
        }
        
        try {
          const steps = await session.page.evaluate(() => {
            return window.__recordedSteps || [];
          }).catch(() => []);

          if (steps.length > 0) {
            logger.debug('Browser poll fetched steps', { sessionId, count: steps.length, steps: steps.map(s => ({ action: s.action, selector: s.selector })) });
          }

          // Convert fetched steps to our format and add to recording
          for (const step of steps) {
            // Use a unique key combining action, selector, and timestamp
            // Convert timestamp to ISO string for consistent comparison
            const isoTimestamp = new Date(step.timestamp).toISOString();
            const stepKey = `${step.action}|${String(step.selector || 'null')}|${isoTimestamp}`;
            
            // Check if this step already exists in session
            const exists = session.recordedSteps.some(
              s => `${s.action}|${String(s.selector || 'null')}|${s.timestamp}` === stepKey
            );
            
            if (!exists) {
              const newStep = {
                id: `step-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                action: step.action,
                selector: step.selector || null,
                value: step.value || null,
                delay: 0,
                timestamp: isoTimestamp,
                manual: false,
                elementInfo: null
              };
              session.recordedSteps.push(newStep);
              logger.info('Auto-captured step', { sessionId, action: step.action, selector: step.selector, totalSteps: session.recordedSteps.length });
            }
          }
        } catch (err) {
          logger.error('Error polling steps from browser:', { err: err.message, sessionId });
        }
      }, 500); // Poll every 500ms

      logger.info('Polling interval started', { sessionId, interval: '500ms' });

      // Listen for console messages (useful for debugging)
      session.page.on('console', msg => {
        if (msg.text().includes('[RECORDER]')) {
          logger.info(msg.text());
        }
      });

      // Listen for dialog boxes
      session.page.on('dialog', async dialog => {
        logger.info('Dialog detected:', dialog.message());
        await dialog.dismiss();
      });

    } catch (error) {
      logger.error('Listener setup error:', error);
    }
  }

  /**
   * Capture interaction based on element selector and action type
   */
  async captureInteraction(action, selector, value = null, delay = 0) {
    try {
      if (!this.recordingActive || !this.page) {
        throw new Error('Recording not active');
      }

      logger.info('Capturing interaction', { action, selector, value });

      const step = {
        id: `step-${Date.now()}`,
        action,
        selector,
        value: value || null,
        delay: delay || 0,
        timestamp: new Date().toISOString(),
        elementInfo: null
      };

      // Get element information for validation
      try {
        const elementInfo = await this.page.evaluate((sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          return {
            tag: el.tagName,
            text: el.textContent?.substring(0, 50),
            visible: el.offsetParent !== null,
            type: el.type || null
          };
        }, selector);

        step.elementInfo = elementInfo;
      } catch (e) {
        logger.warn('Could not get element info:', e.message);
      }

      this.recordedSteps.push(step);
      logger.info(`Step captured: ${action} on ${selector}`, { stepIndex: this.recordedSteps.length });

      return step;
    } catch (error) {
      logger.error('Capture interaction error:', error);
      throw error;
    }
  }

  /**
   * Execute an action on the page and capture it as a step
   */
  async recordAndExecute(sessionId, action, selector, value = null, options = {}) {
    try {
      const session = this._getSession(sessionId);
      if (!session.recordingActive) {
        throw new Error('Recording not active');
      }

      logger.info('Recording and executing action', { sessionId, action, selector, mode: session.mockMode ? 'mock' : 'browser' });

      let result;

      if (session.mockMode || !session.page) {
        // Mock mode - just simulate the action
        result = `[MOCK] ${action.toUpperCase()} on ${selector}`;
      } else {
        // Real browser mode
        try {
          switch (action.toLowerCase()) {
            case 'click':
              await session.page.click(selector, { timeout: 5000 });
              result = 'Clicked';
              break;

            case 'fill':
              await session.page.fill(selector, value || '', { timeout: 5000 });
              result = `Filled with: ${value}`;
              break;

            case 'type':
              await session.page.type(selector, value || '', { timeout: 5000 });
              result = `Typed: ${value}`;
              break;

            case 'press':
              await session.page.press(selector, value || 'Enter', { timeout: 5000 });
              result = `Pressed: ${value}`;
              break;

            case 'goto':
              await session.page.goto(value || 'about:blank', { waitUntil: 'networkidle' });
              result = `Navigated to: ${value}`;
              break;

            case 'waitfor':
              await session.page.waitForSelector(selector, { timeout: options.timeout || 5000 });
              result = `Waited for: ${selector}`;
              break;

            case 'screenshot':
              const screenshotPath = `screenshot-${Date.now()}.png`;
              await session.page.screenshot({ path: screenshotPath });
              result = `Screenshot saved: ${screenshotPath}`;
              break;

            default:
              throw new Error(`Unknown action: ${action}`);
          }
        } catch (executeError) {
          logger.warn('Browser action failed, continuing in mock mode:', executeError.message);
          result = `[FALLBACK] ${action.toUpperCase()} on ${selector}`;
        }
      }

      // Add delay if specified
      if (options.delay) {
        await new Promise(resolve => setTimeout(resolve, options.delay));
      }

      // Capture the step
      const step = {
        id: `step-${Date.now()}`,
        action,
        selector: selector || '',
        value: value || null,
        delay: options.delay || 0,
        timestamp: new Date().toISOString(),
        manual: false,
        elementInfo: null
      };

      session.recordedSteps.push(step);

      return {
        success: true,
        step,
        result,
        message: `Action "${action}" recorded successfully`
      };
    } catch (error) {
      logger.error('Record and execute error:', error);
      throw {
        code: 'EXECUTION_ERROR',
        message: `Failed to execute ${action}: ${error.message}`,
        statusCode: 400
      };
    }
  }

  /**
   * Stop recording and return all captured steps
   */
  async stopRecording(sessionId) {
    try {
      const session = this._getSession(sessionId);
      logger.info('Stopping recording', { sessionId, stepsCount: session.recordedSteps.length });

      // Stop polling first
      session.recordingActive = false;

      // Wait for final polling cycle to complete
      await new Promise(resolve => setTimeout(resolve, 600));

      if (session.browser) {
        try {
          await session.browser.close();
          logger.info('Browser closed successfully', { sessionId });
        } catch (closeError) {
          logger.warn('Error closing browser:', closeError.message);
        }
      }

      // IMPORTANT: Keep the steps in memory for future retrieval
      const steps = [...session.recordedSteps];

      logger.info('Recording stopped', { sessionId, capturedSteps: steps.length, stepDetails: steps.map(s => ({ action: s.action, selector: s.selector })) });

      return {
        status: 'recording_stopped',
        steps,
        totalSteps: steps.length,
        message: `Recording stopped. Captured ${steps.length} steps.`
      };
    } catch (error) {
      logger.error('Stop recording error:', error);
      const session = this._getSession(sessionId);
      const steps = [...session.recordedSteps];
      session.recordingActive = false;
      
      return {
        status: 'recording_stopped',
        steps,
        totalSteps: steps.length,
        message: `Recording stopped with ${steps.length} steps (with errors).`
      };
    }
  }

  /**
   * Get current recorded steps (for live updates)
   */
  getRecordedSteps(sessionId) {
    const session = this._getSession(sessionId);
    return session.recordedSteps;
  }

  /**
   * Add a manual step to the recording
   */
  async addManualStep(sessionId, action, selector, value = null, delay = 0) {
    try {
      const session = this._getSession(sessionId);
      logger.info('Adding manual step', { sessionId, action, selector });

      const step = {
        id: `step-${Date.now()}`,
        action,
        selector: selector || '',
        value: value || null,
        delay: delay || 0,
        timestamp: new Date().toISOString(),
        manual: true,
        elementInfo: null
      };

      session.recordedSteps.push(step);

      return {
        success: true,
        step,
        message: 'Manual step added'
      };
    } catch (error) {
      logger.error('Add manual step error:', error);
      throw error;
    }
  }

  /**
   * Update a recorded step
   */
  updateStep(sessionId, stepId, updates) {
    try {
      const session = this._getSession(sessionId);
      const stepIndex = session.recordedSteps.findIndex(s => s.id === stepId);

      if (stepIndex === -1) {
        throw new Error(`Step ${stepId} not found`);
      }

      session.recordedSteps[stepIndex] = {
        ...session.recordedSteps[stepIndex],
        ...updates,
        updatedAt: new Date().toISOString()
      };

      logger.info('Step updated', { sessionId, stepId, updates });

      return session.recordedSteps[stepIndex];
    } catch (error) {
      logger.error('Update step error:', error);
      throw error;
    }
  }

  /**
   * Remove a recorded step
   */
  removeStep(sessionId, stepId) {
    try {
      const session = this._getSession(sessionId);
      const stepIndex = session.recordedSteps.findIndex(s => s.id === stepId);

      if (stepIndex === -1) {
        throw new Error(`Step ${stepId} not found`);
      }

      const removed = session.recordedSteps.splice(stepIndex, 1);

      logger.info('Step removed', { sessionId, stepId });

      return {
        success: true,
        removedStep: removed[0],
        message: 'Step removed'
      };
    } catch (error) {
      logger.error('Remove step error:', error);
      throw error;
    }
  }

  /**
   * Clear all steps
   */
  clearSteps(sessionId) {
    const session = this._getSession(sessionId);
    session.recordedSteps = [];
    logger.info('All steps cleared', { sessionId });
    return { message: 'All steps cleared', totalSteps: 0 };
  }

  /**
   * Export recorded steps
   */
  exportSteps(sessionId) {
    const session = this._getSession(sessionId);
    return {
      steps: session.recordedSteps,
      totalSteps: session.recordedSteps.length,
      recordedAt: new Date().toISOString()
    };
  }

  /**
   * Validate steps for code generation
   */
  validateSteps(sessionId) {
    const session = this._getSession(sessionId);
    const errors = [];
    const warnings = [];

    // Check if there are any steps recorded
    if (session.recordedSteps.length === 0) {
      warnings.push('⚠️ No steps recorded. Generating empty template. You can add steps manually or record new ones.');
    }

    session.recordedSteps.forEach((step, idx) => {
      if (!step.action) {
        errors.push(`Step ${idx + 1}: Missing action`);
      }

      if (step.action && !['click', 'fill', 'type', 'press', 'goto', 'waitfor', 'screenshot', 'select'].includes(step.action.toLowerCase())) {
        errors.push(`Step ${idx + 1}: Unknown action "${step.action}"`);
      }

      // For actions that require a selector, validate it exists
      if (step.action && ['click', 'fill', 'type', 'press', 'waitfor', 'select'].includes(step.action.toLowerCase()) && !step.selector) {
        errors.push(`Step ${idx + 1}: Missing selector for ${step.action}`);
      }

      // For goto action, warn if no value but allow it to proceed
      if (step.action && step.action.toLowerCase() === 'goto' && !step.value) {
        warnings.push(`Step ${idx + 1}: "goto" action has no URL value`);
      }
    });

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      totalSteps: session.recordedSteps.length,
      hasWarnings: warnings.length > 0
    };
  }
}

module.exports = new PlaywrightRecorderService();
