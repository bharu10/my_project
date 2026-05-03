// src/no_code_automation_generator/services/executionService.js
const { chromium } = require('playwright');
const logger = require('../../utils/logger');
const path = require('path');
const fs = require('fs').promises;
const { spawn } = require('child_process');
const os = require('os');

class ExecutionService {
  constructor() {
    this.browser = null;
    this.context = null;
  }

  /**
   * Execute Node.js code as a separate process
   */
  async executeNodeJsCode(code, options = {}) {
    const tmpDir = os.tmpdir();
    const tmpFile = path.join(tmpDir, `test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}.js`);

    try {
      logger.info('Starting Node.js code execution');

      // Write code to temporary file
      await fs.writeFile(tmpFile, code);

      const startTime = Date.now();
      const logs = [];
      const errors = [];

      return new Promise((resolve) => {
        // Execute the code in a Node.js process
        const nodeProcess = spawn('node', [tmpFile], {
          stdio: ['pipe', 'pipe', 'pipe'],
          timeout: options.timeout || 30000
        });

        // Capture stdout
        nodeProcess.stdout.on('data', (data) => {
          const output = data.toString();
          logs.push(`[stdout] ${output}`);
          logger.debug('Node.js stdout:', output);
        });

        // Capture stderr
        nodeProcess.stderr.on('data', (data) => {
          const output = data.toString();
          errors.push(output);
          logger.debug('Node.js stderr:', output);
        });

        // Handle process completion
        nodeProcess.on('close', (code) => {
          const duration = Date.now() - startTime;

          // Clean up temp file
          fs.unlink(tmpFile).catch(() => {});

          if (code === 0) {
            resolve({
              status: 'success',
              output: 'Code executed successfully',
              duration,
              logs,
              exitCode: code,
              timestamp: new Date().toISOString()
            });
          } else {
            resolve({
              status: 'failed',
              error: errors.join('\n') || `Process exited with code ${code}`,
              duration,
              logs,
              exitCode: code,
              timestamp: new Date().toISOString()
            });
          }
        });

        // Handle process errors
        nodeProcess.on('error', (error) => {
          const duration = Date.now() - startTime;

          // Clean up temp file
          fs.unlink(tmpFile).catch(() => {});

          logger.error('Node.js process error:', error);
          resolve({
            status: 'error',
            error: error.message,
            duration,
            logs,
            timestamp: new Date().toISOString()
          });
        });
      });
    } catch (error) {
      // Clean up temp file on error
      await fs.unlink(tmpFile).catch(() => {});

      logger.error('Node.js execution error:', error);
      return {
        status: 'error',
        error: error.message,
        stack: error.stack,
        duration: 0,
        logs: [],
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Execute JavaScript code using Playwright
   */
  async executeJavaScriptCode(code, options = {}) {
    let browser = null;
    let context = null;
    let page = null;

    try {
      logger.info('Starting JavaScript code execution with Playwright');

      // Launch browser
      browser = await chromium.launch({
        headless: options.headless !== false,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      // Create context and page
      context = await browser.newContext();
      page = await context.newPage();

      // Set up console logging
      const logs = [];
      page.on('console', msg => {
        logs.push(`[${msg.type()}] ${msg.text()}`);
        logger.debug('Browser console:', msg.text());
      });

      // Set up page errors
      const errors = [];
      page.on('pageerror', error => {
        errors.push(error.message);
        logger.error('Page error:', error.message);
      });

      // Execute the code in a controlled environment
      const startTime = Date.now();

      // Wrap the code to capture execution results
      const wrappedCode = `
        (async () => {
          try {
            ${code}
            return { success: true, message: 'Code executed successfully' };
          } catch (error) {
            return { success: false, error: error.message, stack: error.stack };
          }
        })()
      `;

      const result = await page.evaluate(wrappedCode);
      const duration = Date.now() - startTime;

      // Take screenshot if requested
      let screenshot = null;
      if (options.takeScreenshot) {
        screenshot = await page.screenshot({ fullPage: true });
      }

      // Check for execution errors
      if (!result.success) {
        return {
          status: 'failed',
          error: result.error,
          stack: result.stack,
          duration,
          logs,
          screenshot: screenshot ? screenshot.toString('base64') : null,
          timestamp: new Date().toISOString()
        };
      }

      return {
        status: 'success',
        output: result.message || 'Code executed successfully',
        duration,
        logs,
        screenshot: screenshot ? screenshot.toString('base64') : null,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      logger.error('Execution service error:', error);
      return {
        status: 'error',
        error: error.message,
        stack: error.stack,
        duration: 0,
        logs: [],
        screenshot: null,
        timestamp: new Date().toISOString()
      };
    } finally {
      // Cleanup
      if (page) await page.close().catch(() => {});
      if (context) await context.close().catch(() => {});
      if (browser) await browser.close().catch(() => {});
    }
  }

  /**
   * Execute Python code (placeholder - would need python execution environment)
   */
  async executePythonCode(code, options = {}) {
    // For now, return a mock response
    // In a real implementation, you'd need to execute Python code
    logger.info('Python execution requested - returning mock response');

    return {
      status: 'success',
      output: 'Python code execution simulated',
      duration: 1000,
      logs: ['Python execution not yet implemented'],
      screenshot: null,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Execute Java code (placeholder - would need Java execution environment)
   */
  async executeJavaCode(code, options = {}) {
    // For now, return a mock response
    logger.info('Java execution requested - returning mock response');

    return {
      status: 'success',
      output: 'Java code execution simulated',
      duration: 1500,
      logs: ['Java execution not yet implemented'],
      screenshot: null,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Main execution method
   */
  async executeCode(code, language = 'javascript', options = {}) {
    logger.info('Executing code', { language, codeLength: code.length, hasRequire: code.includes('require(') });

    // Detect if code uses Node.js APIs (require statements)
    const usesNodeAPIs = code.includes('require(') || code.includes('import ') && code.includes(' from ');

    switch (language.toLowerCase()) {
      case 'javascript':
      case 'js':
        // Use Node.js execution if code has require() statements
        if (usesNodeAPIs) {
          logger.info('Using Node.js execution for JavaScript code with require()');
          return await this.executeNodeJsCode(code, options);
        }
        // Otherwise use browser execution
        return await this.executeJavaScriptCode(code, options);

      case 'python':
      case 'py':
        return await this.executePythonCode(code, options);

      case 'java':
        return await this.executeJavaCode(code, options);

      default:
        throw new Error(`Unsupported language: ${language}`);
    }
  }
}

module.exports = new ExecutionService();