// src/no_code_automation_generator/services/exportService.js
const logger = require('../../utils/logger');
const fs = require('fs').promises;
const path = require('path');

class ExportService {
  constructor() {
    this.exportFormats = {
      'json': this._exportAsJSON.bind(this),
      'javascript': this._exportAsJavaScript.bind(this),
      'python': this._exportAsPython.bind(this),
      'java': this._exportAsJava.bind(this),
      'postman': this._exportAsPostman.bind(this),
      'cucumber': this._exportAsCucumber.bind(this),
      'markdown': this._exportAsMarkdown.bind(this),
      'html': this._exportAsHTML.bind(this)
    };
  }

  /**
   * Export recorded steps in specified format
   */
  async exportSteps(steps, format, options = {}) {
    try {
      const exportFunction = this.exportFormats[format.toLowerCase()];

      if (!exportFunction) {
        throw new Error(`Unsupported export format: ${format}`);
      }

      logger.info('Exporting steps', { format, stepCount: steps.length });

      const result = await exportFunction(steps, options);

      return {
        success: true,
        format,
        content: result.content,
        filename: result.filename,
        mimeType: result.mimeType,
        metadata: {
          exportedAt: new Date().toISOString(),
          stepCount: steps.length,
          format
        }
      };
    } catch (error) {
      logger.error('Export failed:', error);
      throw {
        code: 'EXPORT_ERROR',
        message: `Failed to export in ${format} format: ${error.message}`,
        statusCode: 500
      };
    }
  }

  /**
   * Export as JSON format
   */
  async _exportAsJSON(steps, options) {
    const content = JSON.stringify({
      metadata: {
        exportedAt: new Date().toISOString(),
        version: '1.0',
        description: options.description || 'Exported test automation steps',
        totalSteps: steps.length
      },
      steps: steps.map(step => ({
        id: step.id,
        action: step.action,
        selector: step.selector,
        value: step.value,
        delay: step.delay,
        timestamp: step.timestamp,
        elementInfo: step.elementInfo,
        manual: step.manual || false,
        healed: step.healed || false,
        healingReason: step.healingReason || null
      }))
    }, null, 2);

    return {
      content,
      filename: `test-steps-${Date.now()}.json`,
      mimeType: 'application/json'
    };
  }

  /**
   * Export as JavaScript/Playwright format
   */
  async _exportAsJavaScript(steps, options) {
    const framework = options.framework || 'playwright';
    const testName = options.testName || 'GeneratedTest';

    let imports = '';
    let setup = '';
    let teardown = '';

    if (framework === 'playwright') {
      imports = `const { test, expect } = require('@playwright/test');`;
      setup = `
  await page.goto('about:blank');`;
      teardown = `
  // Teardown code here`;
    } else if (framework === 'cypress') {
      imports = `describe('${testName}', () => {`;
      setup = `
  cy.visit('about:blank');`;
      teardown = `
});`;
    }

    const stepCode = steps.map(step => this._convertStepToJavaScript(step, framework)).join('\n');

    const content = `${imports}

test('${testName}', async ({ page }) => {
  // Setup
  ${setup.trim()}

  // Test steps
  ${stepCode}

  ${teardown.trim()}
});`;

    return {
      content,
      filename: `${testName.toLowerCase().replace(/\s+/g, '-')}.js`,
      mimeType: 'application/javascript'
    };
  }

  /**
   * Export as Python format
   */
  async _exportAsPython(steps, options) {
    const framework = options.framework || 'playwright';
    const testName = options.testName || 'GeneratedTest';

    let imports = '';
    let setup = '';
    let teardown = '';

    if (framework === 'playwright') {
      imports = `from playwright.sync_api import Page, expect

def test_${testName.toLowerCase().replace(/\s+/g, '_')}(page: Page):`;
      setup = `
    page.goto("about:blank")`;
      teardown = `
    # Teardown code here`;
    } else if (framework === 'selenium') {
      imports = `from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

def test_${testName.toLowerCase().replace(/\s+/g, '_')}():
    driver = webdriver.Chrome()
    wait = WebDriverWait(driver, 10)`;
      setup = `
    driver.get("about:blank")`;
      teardown = `
    driver.quit()`;
    }

    const stepCode = steps.map(step => this._convertStepToPython(step, framework)).join('\n');

    const content = `${imports}${setup}${stepCode}${teardown}`;

    return {
      content,
      filename: `test_${testName.toLowerCase().replace(/\s+/g, '_')}.py`,
      mimeType: 'text/x-python'
    };
  }

  /**
   * Export as Java format
   */
  async _exportAsJava(steps, options) {
    const framework = options.framework || 'selenium';
    const testName = options.testName || 'GeneratedTest';
    const className = testName.replace(/\s+/g, '');

    let imports = '';
    let setup = '';
    let teardown = '';

    if (framework === 'selenium') {
      imports = `import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.By;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.junit.Test;
import java.time.Duration;

public class ${className}Test {
    private WebDriver driver;
    private WebDriverWait wait;

    @Test
    public void test${className}() {`;
      setup = `
        driver = new ChromeDriver();
        wait = new WebDriverWait(driver, Duration.ofSeconds(10));
        driver.get("about:blank");`;
      teardown = `
        driver.quit();
    }
}`;
    }

    const stepCode = steps.map(step => this._convertStepToJava(step, framework)).join('\n');

    const content = `${imports}${setup}${stepCode}${teardown}`;

    return {
      content,
      filename: `${className}Test.java`,
      mimeType: 'text/x-java-source'
    };
  }

  /**
   * Export as Postman collection
   */
  async _exportAsPostman(steps, options) {
    const collection = {
      info: {
        name: options.collectionName || 'Generated API Tests',
        description: 'API tests generated from recorded steps',
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
      },
      item: steps
        .filter(step => step.action === 'goto' || step.action === 'click')
        .map((step, index) => ({
          name: `Step ${index + 1}: ${step.action}`,
          request: {
            method: step.action === 'goto' ? 'GET' : 'POST',
            header: [],
            url: {
              raw: step.value || step.selector || 'about:blank'
            }
          }
        }))
    };

    return {
      content: JSON.stringify(collection, null, 2),
      filename: `${options.collectionName || 'api-tests'}.postman_collection.json`,
      mimeType: 'application/json'
    };
  }

  /**
   * Export as Cucumber feature file
   */
  async _exportAsCucumber(steps, options) {
    const featureName = options.featureName || 'Generated Feature';
    const scenarioName = options.scenarioName || 'Generated Scenario';

    const stepsGherkin = steps.map(step => {
      const action = step.action.toLowerCase();
      let gherkinStep = '';

      switch (action) {
        case 'goto':
          gherkinStep = `    When I navigate to "${step.value}"`;
          break;
        case 'click':
          gherkinStep = `    When I click on "${step.elementInfo?.accessibleName || step.selector}"`;
          break;
        case 'fill':
          gherkinStep = `    When I fill "${step.selector}" with "${step.value}"`;
          break;
        case 'waitfor':
          gherkinStep = `    When I wait for "${step.selector}" to be visible`;
          break;
        default:
          gherkinStep = `    When I perform ${action} on "${step.selector}"`;
      }

      return gherkinStep;
    }).join('\n');

    const content = `Feature: ${featureName}

  Scenario: ${scenarioName}
    Given I am on the application
${stepsGherkin}
    Then the action should be completed successfully`;

    return {
      content,
      filename: `${featureName.toLowerCase().replace(/\s+/g, '_')}.feature`,
      mimeType: 'text/plain'
    };
  }

  /**
   * Export as Markdown documentation
   */
  async _exportAsMarkdown(steps, options) {
    const title = options.title || 'Test Automation Steps';
    const description = options.description || 'Generated test automation documentation';

    const stepsMarkdown = steps.map((step, index) => {
      const elementInfo = step.elementInfo || {};
      return `### Step ${index + 1}: ${step.action.toUpperCase()}

**Selector:** \`${step.selector || 'N/A'}\`
**Value:** ${step.value || 'N/A'}
**Delay:** ${step.delay || 0}ms
**Element Info:**
- Tag: ${elementInfo.tag || 'unknown'}
- Text: ${elementInfo.text || 'N/A'}
- Role: ${elementInfo.role || 'N/A'}
- Accessible Name: ${elementInfo.accessibleName || 'N/A'}
- Visible: ${elementInfo.visible ? 'Yes' : 'No'}
- Clickable: ${elementInfo.clickable ? 'Yes' : 'No'}

${step.healed ? `**⚡ Healed:** ${step.healingReason}` : ''}`;
    }).join('\n\n');

    const content = `# ${title}

${description}

**Generated on:** ${new Date().toISOString()}
**Total Steps:** ${steps.length}

## Test Steps

${stepsMarkdown}

## Execution Notes

- All steps are automatically captured using accessibility-first selectors
- Elements are identified using ARIA labels, roles, and semantic HTML
- Steps can be healed automatically if execution fails
- Supports multiple programming languages and frameworks`;

    return {
      content,
      filename: `${title.toLowerCase().replace(/\s+/g, '-')}.md`,
      mimeType: 'text/markdown'
    };
  }

  /**
   * Export as HTML report
   */
  async _exportAsHTML(steps, options) {
    const title = options.title || 'Test Automation Report';

    const stepsHTML = steps.map((step, index) => {
      const elementInfo = step.elementInfo || {};
      return `
      <div class="step-card ${step.healed ? 'healed' : ''}">
        <h3>Step ${index + 1}: ${step.action.toUpperCase()}</h3>
        <div class="step-details">
          <p><strong>Selector:</strong> <code>${step.selector || 'N/A'}</code></p>
          <p><strong>Value:</strong> ${step.value || 'N/A'}</p>
          <p><strong>Delay:</strong> ${step.delay || 0}ms</p>
          <div class="element-info">
            <h4>Element Information</h4>
            <ul>
              <li><strong>Tag:</strong> ${elementInfo.tag || 'unknown'}</li>
              <li><strong>Text:</strong> ${elementInfo.text || 'N/A'}</li>
              <li><strong>Role:</strong> ${elementInfo.role || 'N/A'}</li>
              <li><strong>Accessible Name:</strong> ${elementInfo.accessibleName || 'N/A'}</li>
              <li><strong>Visible:</strong> ${elementInfo.visible ? 'Yes' : 'No'}</li>
              <li><strong>Clickable:</strong> ${elementInfo.clickable ? 'Yes' : 'No'}</li>
            </ul>
          </div>
          ${step.healed ? `<div class="healed-badge">⚡ Healed: ${step.healingReason}</div>` : ''}
        </div>
      </div>`;
    }).join('\n');

    const content = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .header { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px; }
        .step-card { background: white; padding: 15px; margin-bottom: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .step-card.healed { border-left: 4px solid #10b981; }
        .step-details { margin-top: 10px; }
        code { background: #f0f0f0; padding: 2px 4px; border-radius: 3px; }
        .element-info { background: #f9f9f9; padding: 10px; border-radius: 5px; margin-top: 10px; }
        .element-info ul { list-style: none; padding: 0; }
        .element-info li { margin-bottom: 5px; }
        .healed-badge { background: #10b981; color: white; padding: 5px 10px; border-radius: 15px; display: inline-block; margin-top: 10px; font-size: 0.8em; }
    </style>
</head>
<body>
    <div class="header">
        <h1>${title}</h1>
        <p><strong>Generated on:</strong> ${new Date().toISOString()}</p>
        <p><strong>Total Steps:</strong> ${steps.length}</p>
    </div>

    <div class="steps">
        ${stepsHTML}
    </div>
</body>
</html>`;

    return {
      content,
      filename: `${title.toLowerCase().replace(/\s+/g, '-')}.html`,
      mimeType: 'text/html'
    };
  }

  /**
   * Convert step to JavaScript code
   */
  _convertStepToJavaScript(step, framework) {
    const indent = '  ';
    let code = '';

    switch (step.action.toLowerCase()) {
      case 'goto':
        code = framework === 'playwright' ?
          `${indent}await page.goto('${step.value}');` :
          `${indent}cy.visit('${step.value}');`;
        break;
      case 'click':
        code = framework === 'playwright' ?
          `${indent}await page.click('${step.selector}');` :
          `${indent}cy.get('${step.selector}').click();`;
        break;
      case 'fill':
        code = framework === 'playwright' ?
          `${indent}await page.fill('${step.selector}', '${step.value}');` :
          `${indent}cy.get('${step.selector}').type('${step.value}');`;
        break;
      case 'waitfor':
        code = framework === 'playwright' ?
          `${indent}await page.waitForSelector('${step.selector}');` :
          `${indent}cy.get('${step.selector}').should('be.visible');`;
        break;
      case 'select':
        code = framework === 'playwright' ?
          `${indent}await page.selectOption('${step.selector}', '${step.value}');` :
          `${indent}cy.get('${step.selector}').select('${step.value}');`;
        break;
      default:
        code = `${indent}// TODO: Implement ${step.action} action`;
    }

    if (step.delay > 0) {
      code += framework === 'playwright' ?
        `\n${indent}await page.waitForTimeout(${step.delay});` :
        `\n${indent}cy.wait(${step.delay});`;
    }

    return code;
  }

  /**
   * Convert step to Python code
   */
  _convertStepToPython(step, framework) {
    const indent = '    ';
    let code = '';

    switch (step.action.toLowerCase()) {
      case 'goto':
        code = framework === 'playwright' ?
          `${indent}page.goto("${step.value}")` :
          `${indent}driver.get("${step.value}")`;
        break;
      case 'click':
        code = framework === 'playwright' ?
          `${indent}page.click("${step.selector}")` :
          `${indent}wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "${step.selector}"))).click()`;
        break;
      case 'fill':
        code = framework === 'playwright' ?
          `${indent}page.fill("${step.selector}", "${step.value}")` :
          `${indent}wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "${step.selector}"))).send_keys("${step.value}")`;
        break;
      case 'waitfor':
        code = framework === 'playwright' ?
          `${indent}page.wait_for_selector("${step.selector}")` :
          `${indent}wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "${step.selector}"))`;
        break;
      default:
        code = `${indent}# TODO: Implement ${step.action} action`;
    }

    if (step.delay > 0) {
      code += framework === 'playwright' ?
        `\n${indent}page.wait_for_timeout(${step.delay})` :
        `\n${indent}time.sleep(${step.delay / 1000})`;
    }

    return code;
  }

  /**
   * Convert step to Java code
   */
  _convertStepToJava(step, framework) {
    const indent = '        ';
    let code = '';

    switch (step.action.toLowerCase()) {
      case 'goto':
        code = `${indent}driver.get("${step.value}");`;
        break;
      case 'click':
        code = `${indent}wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector("${step.selector}"))).click();`;
        break;
      case 'fill':
        code = `${indent}wait.until(ExpectedConditions.presenceOfElementLocated(By.cssSelector("${step.selector}"))).sendKeys("${step.value}");`;
        break;
      case 'waitfor':
        code = `${indent}wait.until(ExpectedConditions.presenceOfElementLocated(By.cssSelector("${step.selector}")));`;
        break;
      default:
        code = `${indent}// TODO: Implement ${step.action} action`;
    }

    if (step.delay > 0) {
      code += `\n${indent}Thread.sleep(${step.delay});`;
    }

    return code;
  }

  /**
   * Get supported export formats
   */
  getSupportedFormats() {
    return Object.keys(this.exportFormats);
  }

  /**
   * Validate export options for a format
   */
  validateExportOptions(format, options) {
    const validations = {
      'javascript': ['framework', 'testName'],
      'python': ['framework', 'testName'],
      'java': ['framework', 'testName'],
      'postman': ['collectionName'],
      'cucumber': ['featureName', 'scenarioName'],
      'markdown': ['title', 'description'],
      'html': ['title']
    };

    const required = validations[format] || [];
    const missing = required.filter(key => !options[key]);

    return {
      valid: missing.length === 0,
      missing,
      required
    };
  }
}

module.exports = new ExportService();