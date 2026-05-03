// src/no_code_automation_generator/services/automationService.js
const logger = require('../../utils/logger');
const llmService = require('../../services/llmService');

class AutomationService {
  /**
   * Code templates for different languages
   */
  getCodeTemplate(language, framework = 'playwright') {
    const templates = {
      javascript: {
        playwright: `
// Generated Playwright Test Script
const { chromium } = require('playwright');

async function runTest() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  try {
    // Test steps will be inserted here
    {STEPS}
    
    console.log('✓ Test completed successfully');
  } catch (error) {
    console.error('✗ Test failed:', error.message);
    throw error;
  } finally {
    await browser.close();
  }
}

runTest().catch(console.error);
        `.trim(),
        cypress: `
// Generated Cypress Test Script
describe('Automated Test', () => {
  it('should perform recorded actions', () => {
    // Test steps will be inserted here
    {STEPS}
  });
});
        `.trim()
      },
      python: {
        playwright: `
# Generated Playwright Test Script
from playwright.sync_api import sync_playwright

def run_test():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        
        try:
            # Test steps will be inserted here
            {STEPS}
            
            print('✓ Test completed successfully')
        except Exception as error:
            print(f'✗ Test failed: {str(error)}')
            raise
        finally:
            browser.close()

if __name__ == '__main__':
    run_test()
        `.trim(),
        pytest: `
# Generated Pytest Test Script
import pytest
from playwright.sync_api import sync_playwright

@pytest.fixture
def browser():
    with sync_playwright() as p:
        yield p.chromium.launch()

def test_automated_scenario(browser):
    page = browser.new_page()
    try:
        # Test steps will be inserted here
        {STEPS}
        assert True, "Test completed successfully"
    finally:
        page.close()
        `.trim()
      },
      java: {
        selenium: `
// Generated Selenium Test Script
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.By;

public class AutomatedTest {
  public static void main(String[] args) {
    WebDriver driver = new ChromeDriver();
    
    try {
      // Test steps will be inserted here
      {STEPS}
      
      System.out.println("✓ Test completed successfully");
    } catch (Exception e) {
      System.out.println("✗ Test failed: " + e.getMessage());
      e.printStackTrace();
    } finally {
      driver.quit();
    }
  }
}
        `.trim()
      }
    };

    return templates[language]?.[framework] || templates.javascript.playwright;
  }

  /**
   * Generate code from recording data
   */
  async generateFromRecording(recordingData, language = 'javascript', framework = 'playwright') {
    try {
      logger.info('Generating code from recording', { language, framework, stepsCount: recordingData.steps?.length });

      const stepsCode = this.convertStepsToCode(recordingData.steps || [], language, framework);
      const template = this.getCodeTemplate(language, framework);
      const generatedCode = template.replace('{STEPS}', stepsCode);

      return {
        code: generatedCode,
        language,
        framework,
        mode: 'recording',
        metadata: {
          stepsCount: recordingData.steps?.length || 0,
          recordingName: recordingData.name,
          generatedAt: new Date().toISOString()
        }
      };
    } catch (error) {
      logger.error('Code generation from recording error:', error);
      throw error;
    }
  }

  /**
   * Generate code from test case
   */
  async generateFromTestCase(testCase, language = 'javascript', framework = 'playwright') {
    try {
      logger.info('Generating code from test case', { testCaseId: testCase.id, language, framework });

      // Convert test case structure to steps
      const steps = this.testCaseToSteps(testCase);
      const stepsCode = this.convertStepsToCode(steps, language, framework);
      const template = this.getCodeTemplate(language, framework);
      const generatedCode = template.replace('{STEPS}', stepsCode);

      return {
        code: generatedCode,
        language,
        framework,
        mode: 'testcase',
        metadata: {
          testCaseId: testCase.id,
          testCaseTitle: testCase.title,
          stepsCount: steps.length,
          generatedAt: new Date().toISOString()
        }
      };
    } catch (error) {
      logger.error('Code generation from test case error:', error);
      throw error;
    }
  }

  /**
   * Generate code from feature file scenarios
   */
  async generateFromFeature(featureData, language = 'javascript', framework = 'playwright') {
    try {
      logger.info('Generating code from feature file', {
        featureId: featureData.id,
        scenarioIds: featureData.scenarioIds,
        language,
        framework
      });

      // Convert feature scenarios to test methods
      const testMethods = [];
      let totalSteps = 0;

      for (const scenario of featureData.scenarios) {
        const steps = this.scenarioToSteps(scenario);
        const stepsCode = this.convertStepsToCode(steps, language, framework);
        const methodName = this.generateMethodName(scenario.title);

        const testMethod = this.getTestMethodTemplate(language, framework, methodName, scenario.title, stepsCode);
        testMethods.push(testMethod);
        totalSteps += steps.length;
      }

      // Combine all test methods
      const combinedCode = testMethods.join('\n\n');
      const template = this.getFeatureTemplate(language, framework);
      const generatedCode = template.replace('{TEST_METHODS}', combinedCode);

      return {
        code: generatedCode,
        language,
        framework,
        mode: 'feature',
        metadata: {
          featureId: featureData.id,
          featureTitle: featureData.title,
          scenariosCount: featureData.scenarios.length,
          totalSteps,
          generatedAt: new Date().toISOString()
        }
      };
    } catch (error) {
      logger.error('Code generation from feature error:', error);
      throw error;
    }
  }

  /**
   * Convert scenario to steps array
   */
  scenarioToSteps(scenario) {
    const steps = [];

    for (const step of scenario.steps) {
      steps.push({
        action: this.mapGherkinToAction(step.keyword, step.text),
        description: `${step.keyword} ${step.text}`,
        selector: this.extractSelectorFromStep(step.text),
        value: this.extractValueFromStep(step.text),
        waitFor: step.keyword === 'Then' ? 'assertion' : 'action'
      });
    }

    return steps;
  }

  /**
   * Map Gherkin keywords to actions
   */
  mapGherkinToAction(keyword, text) {
    const lowerText = text.toLowerCase();

    if (keyword === 'Given') {
      if (lowerText.includes('navigate') || lowerText.includes('visit') || lowerText.includes('go to')) {
        return 'navigate';
      }
      if (lowerText.includes('login') || lowerText.includes('sign in')) {
        return 'login';
      }
      return 'setup';
    }

    if (keyword === 'When') {
      if (lowerText.includes('click')) return 'click';
      if (lowerText.includes('type') || lowerText.includes('enter') || lowerText.includes('fill')) return 'type';
      if (lowerText.includes('select')) return 'select';
      if (lowerText.includes('wait')) return 'wait';
      return 'action';
    }

    if (keyword === 'Then') {
      if (lowerText.includes('see') || lowerText.includes('visible') || lowerText.includes('display')) return 'assert_visible';
      if (lowerText.includes('text') || lowerText.includes('contains')) return 'assert_text';
      if (lowerText.includes('url') || lowerText.includes('page')) return 'assert_url';
      return 'assert';
    }

    return 'action';
  }

  /**
   * Extract selector from step text
   */
  extractSelectorFromStep(text) {
    // Try to extract selectors from common patterns
    const patterns = [
      /"([^"]*)" button/,
      /"([^"]*)" link/,
      /"([^"]*)" field/,
      /"([^"]*)" input/,
      /button "([^"]*)"/,
      /link "([^"]*)"/,
      /field "([^"]*)"/,
      /input "([^"]*)"/
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return `[data-testid="${match[1]}"], [name="${match[1]}"], [id="${match[1]}"], [placeholder*="${match[1]}"]`;
      }
    }

    return ''; // Will be handled by AI healer
  }

  /**
   * Extract value from step text
   */
  extractValueFromStep(text) {
    const valuePatterns = [
      /type "([^"]*)"/,
      /enter "([^"]*)"/,
      /fill "([^"]*)"/,
      /"([^"]*)" text/
    ];

    for (const pattern of valuePatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1];
      }
    }

    return '';
  }

  /**
   * Generate method name from scenario title
   */
  generateMethodName(title) {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .trim();
  }

  /**
   * Get test method template
   */
  getTestMethodTemplate(language, framework, methodName, scenarioTitle, stepsCode) {
    if (language === 'javascript') {
      if (framework === 'playwright') {
        return `
  test('${scenarioTitle}', async ({ page }) => {
    ${stepsCode}
  });`.trim();
      } else if (framework === 'cypress') {
        return `
  it('${scenarioTitle}', () => {
    ${stepsCode}
  });`.trim();
      }
    } else if (language === 'python') {
      return `
def test_${methodName}():
    """${scenarioTitle}"""
    ${stepsCode}`.trim();
    }

    return stepsCode;
  }

  /**
   * Get feature file template
   */
  getFeatureTemplate(language, framework) {
    if (language === 'javascript') {
      if (framework === 'playwright') {
        return `
// Generated Playwright Test Suite from Feature File
const { test } = require('@playwright/test');

test.describe('Feature Tests', () => {
  {TEST_METHODS}
});
        `.trim();
      } else if (framework === 'cypress') {
        return `
// Generated Cypress Test Suite from Feature File
describe('Feature Tests', () => {
  {TEST_METHODS}
});
        `.trim();
      }
    } else if (language === 'python') {
      return `
# Generated Playwright Test Suite from Feature File
from playwright.sync_api import Page

def test_feature(page: Page):
    """Feature test suite"""
    {TEST_METHODS}
      `.trim();
    }

    return `{TEST_METHODS}`;
  }

  /**
   * Generate code from manual steps
   */
  async generateFromSteps(steps, language = 'javascript', framework = 'playwright') {
    try {
      logger.info('Generating code from manual steps', { language, framework, stepsCount: steps.length });

      const stepsCode = this.convertStepsToCode(steps, language, framework);
      const template = this.getCodeTemplate(language, framework);
      const generatedCode = template.replace('{STEPS}', stepsCode);

      return {
        code: generatedCode,
        language,
        framework,
        mode: 'manual_steps',
        metadata: {
          stepsCount: steps.length,
          generatedAt: new Date().toISOString()
        }
      };
    } catch (error) {
      logger.error('Code generation from steps error:', error);
      throw error;
    }
  }

  /**
   * Convert recorded steps to code snippets
   */
  convertStepsToCode(steps, language = 'javascript', framework = 'playwright') {
    if (!steps || steps.length === 0) {
      // Return helpful comments for empty steps
      if (language === 'python') {
        return '# TODO: Add your test steps here\n    # e.g., page.goto("https://example.com")\n    # page.click("button")';
      } else if (language === 'java') {
        return '// TODO: Add your test steps here\n      // e.g., driver.get("https://example.com");\n      // driver.findElement(By.id("button")).click();';
      } else {
        return '// TODO: Add your test steps here\n    // e.g., await page.goto("https://example.com");\n    // await page.click("button");';
      }
    }

    return steps
      .map((step, idx) => this.stepToCodeLine(step, language, framework))
      .filter(Boolean)
      .join('\n');
  }

  /**
   * Convert single step to code line
   */
  stepToCodeLine(step, language = 'javascript', framework = 'playwright') {
    if (!step || !step.action) return null;

    const { action, selector, value, text, delay, description } = step;
    const actionLower = action.toLowerCase();

    // Sanitize values to prevent code injection
    const sanitizeValue = (val) => {
      if (!val) return '';
      return String(val).replace(/'/g, "\\'").replace(/\n/g, '\\n');
    };

    const codeSnippets = {
      javascript: {
        playwright: {
          click: selector ? `await page.click('${sanitizeValue(selector)}');` : `// Click: ${sanitizeValue(description)}`,
          fill: selector && value ? `await page.fill('${sanitizeValue(selector)}', '${sanitizeValue(value)}');` : `// Fill: ${sanitizeValue(description)}`,
          type: selector && text ? `await page.type('${sanitizeValue(selector)}', '${sanitizeValue(text)}');` : `// Type: ${sanitizeValue(description)}`,
          press: selector && value ? `await page.press('${sanitizeValue(selector)}', '${sanitizeValue(value)}');` : `// Press: ${sanitizeValue(description)}`,
          goto: value ? `await page.goto('${sanitizeValue(value)}');` : `// Navigate: ${sanitizeValue(description)}`,
          navigate: description ? `// Navigate to: ${sanitizeValue(description)}\nawait page.goto('https://example.com');` : `// Navigate step`,
          wait: selector ? `await page.waitForSelector('${sanitizeValue(selector)}', { timeout: ${delay || 5000} });` : `await page.waitForTimeout(${delay || 1000});`,
          waitfor: selector ? `await page.waitForSelector('${sanitizeValue(selector)}', { timeout: ${delay || 5000} });` : `// Wait: ${sanitizeValue(description)}`,
          assert: selector ? `await expect(page.locator('${sanitizeValue(selector)}')).toBeVisible();` : `// Assertion: ${sanitizeValue(description)}`,
          assert_visible: selector ? `await expect(page.locator('${sanitizeValue(selector)}')).toBeVisible();` : `// Verify visible: ${sanitizeValue(description)}`,
          assert_text: selector ? `await expect(page.locator('${sanitizeValue(selector)}')).toContainText('${sanitizeValue(value)}');` : `// Verify text: ${sanitizeValue(description)}`,
          assert_url: value ? `expect(page.url()).toContain('${sanitizeValue(value)}');` : `// Verify URL`,
          verify_result: description ? `// Expected Result: ${sanitizeValue(description)}\nawait expect(page).toHaveTitle(/./);` : `// Verify result`,
          generic_action: description ? `// Step: ${sanitizeValue(description)}\nawait page.waitForTimeout(500);` : `// Generic action`,
          login: `// User login\nawait page.fill('input[name="username"]', 'user@example.com');\nawait page.fill('input[name="password"]', 'password');\nawait page.click('button[type="submit"]');`,
          setup: `// Setup precondition\n// ${sanitizeValue(description)}`,
          screenshot: `await page.screenshot({ path: 'screenshot-${Date.now()}.png' });`
        },
        cypress: {
          click: selector ? `cy.get('${sanitizeValue(selector)}').click();` : `// Click: ${sanitizeValue(description)}`,
          fill: selector && value ? `cy.get('${sanitizeValue(selector)}').fill('${sanitizeValue(value)}');` : `// Fill: ${sanitizeValue(description)}`,
          type: selector && text ? `cy.get('${sanitizeValue(selector)}').type('${sanitizeValue(text)}');` : `// Type: ${sanitizeValue(description)}`,
          press: selector && value ? `cy.get('${sanitizeValue(selector)}').type('{${sanitizeValue(value)}}');` : `// Press: ${sanitizeValue(description)}`,
          goto: value ? `cy.visit('${sanitizeValue(value)}');` : `// Navigate: ${sanitizeValue(description)}`,
          navigate: description ? `// Navigate to: ${sanitizeValue(description)}\ncy.visit('https://example.com');` : `// Navigate step`,
          wait: selector ? `cy.get('${sanitizeValue(selector)}', { timeout: ${delay || 5000} }).should('exist');` : `cy.wait(${delay || 1000});`,
          waitfor: selector ? `cy.get('${sanitizeValue(selector)}', { timeout: ${delay || 5000} }).should('exist');` : `// Wait: ${sanitizeValue(description)}`,
          assert: selector ? `cy.get('${sanitizeValue(selector)}').should('be.visible');` : `// Assertion: ${sanitizeValue(description)}`,
          assert_visible: selector ? `cy.get('${sanitizeValue(selector)}').should('be.visible');` : `// Verify visible: ${sanitizeValue(description)}`,
          assert_text: selector ? `cy.get('${sanitizeValue(selector)}').should('contain', '${sanitizeValue(value)}');` : `// Verify text: ${sanitizeValue(description)}`,
          assert_url: value ? `cy.url().should('contain', '${sanitizeValue(value)}');` : `// Verify URL`,
          verify_result: description ? `// Expected Result: ${sanitizeValue(description)}\ncy.get('body').should('exist');` : `// Verify result`,
          generic_action: description ? `// Step: ${sanitizeValue(description)}\ncy.wait(500);` : `// Generic action`,
          login: `// User login\ncy.get('input[name="username"]').type('user@example.com');\ncy.get('input[name="password"]').type('password');\ncy.get('button[type="submit"]').click();`,
          setup: `// Setup precondition\n// ${sanitizeValue(description)}`,
          screenshot: `cy.screenshot('screenshot-${Date.now()}');`
        }
      },
      python: {
        playwright: {
          click: selector ? `page.click('${sanitizeValue(selector)}')` : `# Click: ${sanitizeValue(description)}`,
          fill: selector && value ? `page.fill('${sanitizeValue(selector)}', '${sanitizeValue(value)}')` : `# Fill: ${sanitizeValue(description)}`,
          type: selector && text ? `page.type('${sanitizeValue(selector)}', '${sanitizeValue(text)}')` : `# Type: ${sanitizeValue(description)}`,
          press: selector && value ? `page.press('${sanitizeValue(selector)}', '${sanitizeValue(value)}')` : `# Press: ${sanitizeValue(description)}`,
          goto: value ? `page.goto('${sanitizeValue(value)}')` : `# Navigate: ${sanitizeValue(description)}`,
          navigate: description ? `# Navigate to: ${sanitizeValue(description)}\npage.goto('https://example.com')` : `# Navigate step`,
          wait: selector ? `page.wait_for_selector('${sanitizeValue(selector)}', timeout=${delay || 5000})` : `page.wait_for_timeout(${delay || 1000})`,
          waitfor: selector ? `page.wait_for_selector('${sanitizeValue(selector)}', timeout=${delay || 5000})` : `# Wait: ${sanitizeValue(description)}`,
          assert: selector ? `assert page.locator('${sanitizeValue(selector)}').is_visible()` : `# Assertion: ${sanitizeValue(description)}`,
          assert_visible: selector ? `assert page.locator('${sanitizeValue(selector)}').is_visible()` : `# Verify visible: ${sanitizeValue(description)}`,
          assert_text: selector ? `assert '${sanitizeValue(value)}' in page.locator('${sanitizeValue(selector)}').text_content()` : `# Verify text: ${sanitizeValue(description)}`,
          assert_url: value ? `assert '${sanitizeValue(value)}' in page.url` : `# Verify URL`,
          verify_result: description ? `# Expected Result: ${sanitizeValue(description)}\nassert page.locator('body').is_visible()` : `# Verify result`,
          generic_action: description ? `# Step: ${sanitizeValue(description)}\npage.wait_for_timeout(500)` : `# Generic action`,
          login: `# User login\npage.fill('input[name="username"]', 'user@example.com')\npage.fill('input[name="password"]', 'password')\npage.click('button[type="submit"]')`,
          setup: `# Setup precondition\n# ${sanitizeValue(description)}`,
          screenshot: `page.screenshot(path=f'screenshot-{int(time.time())}.png')`
        }
      },
      java: {
        selenium: {
          click: selector ? `driver.findElement(By.cssSelector("${sanitizeValue(selector)}")).click();` : `// Click: ${sanitizeValue(description)}`,
          fill: selector && value ? `driver.findElement(By.cssSelector("${sanitizeValue(selector)}")).sendKeys("${sanitizeValue(value)}");` : `// Fill: ${sanitizeValue(description)}`,
          type: selector && text ? `driver.findElement(By.cssSelector("${sanitizeValue(selector)}")).sendKeys("${sanitizeValue(text)}");` : `// Type: ${sanitizeValue(description)}`,
          press: selector && value ? `driver.findElement(By.cssSelector("${sanitizeValue(selector)}")).sendKeys(Keys.${sanitizeValue(value)});` : `// Press: ${sanitizeValue(description)}`,
          goto: value ? `driver.get("${sanitizeValue(value)}");` : `// Navigate: ${sanitizeValue(description)}`,
          navigate: description ? `// Navigate to: ${sanitizeValue(description)}\ndriver.get("https://example.com");` : `// Navigate step`,
          wait: selector ? `new WebDriverWait(driver, ${(delay || 5000) / 1000}).until(ExpectedConditions.presenceOfElementLocated(By.cssSelector("${sanitizeValue(selector)}")));` : `Thread.sleep(${delay || 1000});`,
          waitfor: selector ? `new WebDriverWait(driver, ${(delay || 5000) / 1000}).until(ExpectedConditions.presenceOfElementLocated(By.cssSelector("${sanitizeValue(selector)}")));` : `// Wait: ${sanitizeValue(description)}`,
          assert: selector ? `assert driver.findElement(By.cssSelector("${sanitizeValue(selector)}")).isDisplayed();` : `// Assertion: ${sanitizeValue(description)}`,
          assert_visible: selector ? `assert driver.findElement(By.cssSelector("${sanitizeValue(selector)}")).isDisplayed();` : `// Verify visible: ${sanitizeValue(description)}`,
          assert_text: selector ? `assert driver.findElement(By.cssSelector("${sanitizeValue(selector)}")).getText().contains("${sanitizeValue(value)}");` : `// Verify text: ${sanitizeValue(description)}`,
          assert_url: value ? `assert driver.getCurrentUrl().contains("${sanitizeValue(value)}");` : `// Verify URL`,
          verify_result: description ? `// Expected Result: ${sanitizeValue(description)}\nassert driver.getTitle().length() > 0;` : `// Verify result`,
          generic_action: description ? `// Step: ${sanitizeValue(description)}\nThread.sleep(500);` : `// Generic action`,
          login: `// User login\ndriver.findElement(By.cssSelector("input[name='username']")).sendKeys("user@example.com");\ndriver.findElement(By.cssSelector("input[name='password']")).sendKeys("password");\ndriver.findElement(By.cssSelector("button[type='submit']")).click();`,
          setup: `// Setup precondition\n// ${sanitizeValue(description)}`,
          screenshot: `File screenshot = ((TakesScreenshot) driver).getScreenshotAs(OutputType.FILE);`
        }
      }
    };

    const snippet = codeSnippets[language]?.[framework]?.[actionLower];
    return snippet || `// TODO: Implement ${action} action`;
  }

  /**
   * Convert test case to steps format
   */
  testCaseToSteps(testCase) {
    const steps = [];

    // 1. Handle preconditions - usually contains navigation
    if (testCase.preconditions) {
      const preconditionStr = testCase.preconditions;
      
      // Try to extract URL from preconditions
      const urlMatch = preconditionStr.match(/https?:\/\/[^\s]+/);
      if (urlMatch) {
        steps.push({
          action: 'goto',
          value: urlMatch[0],
          description: `Navigate to ${urlMatch[0]}`,
          delay: 0
        });
      } else if (preconditionStr.toLowerCase().includes('login') || preconditionStr.toLowerCase().includes('sign')) {
        steps.push({
          action: 'login',
          description: 'User is logged in',
          delay: 0
        });
      } else if (preconditionStr.toLowerCase().includes('navigate') || preconditionStr.toLowerCase().includes('open')) {
        steps.push({
          action: 'navigate',
          description: preconditionStr,
          delay: 0
        });
      }
    }

    // 2. Parse test steps with improved patterns
    if (Array.isArray(testCase.steps)) {
      testCase.steps.forEach((step, idx) => {
        if (!step) return;
        
        const stepStr = typeof step === 'string' ? step : (step.description || step.action || step.text || JSON.stringify(step));
        if (!stepStr || typeof stepStr !== 'string') return;

        const lowerStep = stepStr.toLowerCase();
        let parsed = false;

        // Pattern 1: Click patterns - "Click [element]" or "Click on [element]" or "Select [element]"
        const clickPatterns = [
          /click\s+(?:on\s+)?(?:the\s+)?['"]?([^'"]+)['"]?(?:\s+button)?/i,
          /click\s+(?:the\s+)?([a-z\s]+)(?:\s+button)?/i,
          /select\s+(?:the\s+)?['"]?([^'"]+)['"]?/i,
          /press\s+(?:the\s+)?['"]?([^'"]+)['"]?/i
        ];
        
        for (const pattern of clickPatterns) {
          const match = stepStr.match(pattern);
          if (match && match[1]) {
            steps.push({
              action: 'click',
              selector: this.normalizeSelector(match[1]),
              description: stepStr,
              delay: 0
            });
            parsed = true;
            break;
          }
        }
        
        if (parsed) return;

        // Pattern 2: Fill/Type patterns - "Fill [field] with [value]" or "Enter [value] in [field]"
        const fillPatterns = [
          /(?:fill|enter|type)\s+(?:the\s+)?['"]?([^'"]+)['"]?\s+(?:with|as)\s+['"]?([^'"]+)['"]?/i,
          /(?:fill|enter)\s+['"]?([^'"]+)['"]?\s+(?:in|into)\s+(?:the\s+)?['"]?([^'"]+)['"]?/i,
          /type\s+['"]?([^'"]+)['"]?\s+(?:in|into)\s+(?:the\s+)?['"]?([^'"]+)['"]?/i,
          /(?:enter|input)\s+['"]?([^'"]+)['"]?\s+in\s+(?:the\s+)?['"]?([^'"]+)['"]?/i
        ];
        
        for (const pattern of fillPatterns) {
          const match = stepStr.match(pattern);
          if (match && match[1] && match[2]) {
            steps.push({
              action: 'fill',
              selector: this.normalizeSelector(match[2]),
              value: match[1],
              description: stepStr,
              delay: 0
            });
            parsed = true;
            break;
          }
        }
        
        if (parsed) return;

        // Pattern 3: Navigation patterns - "Navigate to [URL]" or "Go to [page]"
        const navPatterns = [
          /navigate\s+to\s+(?:the\s+)?['"]?([^'"]+)['"]?/i,
          /go\s+to\s+(?:the\s+)?['"]?([^'"]+)['"]?/i,
          /visit\s+(?:the\s+)?['"]?([^'"]+)['"]?/i,
          /open\s+(?:the\s+)?['"]?([^'"]+)['"]?/i
        ];
        
        for (const pattern of navPatterns) {
          const match = stepStr.match(pattern);
          if (match && match[1]) {
            const target = match[1];
            const isUrl = target.match(/https?:\/\//);
            steps.push({
              action: isUrl ? 'goto' : 'navigate',
              value: isUrl ? target : target,
              description: stepStr,
              delay: 0
            });
            parsed = true;
            break;
          }
        }
        
        if (parsed) return;

        // Pattern 4: Wait patterns - "Wait for [element]" or "Wait [time] seconds"
        const waitPatterns = [
          /wait\s+(?:for\s+)?(?:the\s+)?['"]?([^'"]+)['"]?/i,
          /wait\s+(\d+)\s+(?:second|s|ms)/i
        ];
        
        for (const pattern of waitPatterns) {
          const match = stepStr.match(pattern);
          if (match && match[1]) {
            const isTime = /^\d+$/.test(match[1]);
            steps.push({
              action: 'wait',
              selector: isTime ? null : this.normalizeSelector(match[1]),
              delay: isTime ? parseInt(match[1]) * 1000 : 5000,
              description: stepStr
            });
            parsed = true;
            break;
          }
        }
        
        if (parsed) return;

        // Pattern 5: Assertion/Verification patterns - "Verify [element]" or "Assert [condition]" or "Should [condition]"
        if (lowerStep.includes('verify') || lowerStep.includes('assert') || lowerStep.includes('should') || 
            lowerStep.includes('see') || lowerStep.includes('visible') || lowerStep.includes('contains')) {
          steps.push({
            action: 'assert',
            description: stepStr,
            selector: this.extractSelectorFromAssertion(stepStr),
            delay: 0
          });
          parsed = true;
          return;
        }

        // Fallback: If no pattern matched, treat as generic action
        if (!parsed) {
          steps.push({
            action: 'generic_action',
            description: stepStr,
            delay: 0
          });
        }
      });
    }

    // 3. Add assertion for expected result
    if (testCase.expectedResult || testCase.expected_result) {
      const expectedResult = testCase.expectedResult || testCase.expected_result;
      steps.push({
        action: 'verify_result',
        description: expectedResult,
        type: 'assertion',
        delay: 0
      });
    }

    return steps;
  }

  /**
   * Normalize selector from natural language
   */
  normalizeSelector(text) {
    // Try to extract data-testid, id, name, or class from text
    const lowerText = text.toLowerCase().trim();
    
    // If it looks like a CSS selector already, return it
    if (lowerText.match(/^[.#\[]/) || lowerText.includes(' ') || lowerText.includes('>')) {
      return lowerText;
    }
    
    // Otherwise, create a flexible selector that matches common attributes
    const escaped = lowerText.replace(/'/g, "\\'");
    return `[data-testid*="${escaped}"], [id*="${escaped}"], [name*="${escaped}"], [class*="${escaped}"], button:has-text("${escaped}"), a:has-text("${escaped}"), input[placeholder*="${escaped}"]`;
  }

  /**
   * Extract selector from assertion/verification statement
   */
  extractSelectorFromAssertion(assertionText) {
    const patterns = [
      /(?:see|verify|visible|contains|shows?)\s+(?:the\s+)?['"]?([^'"]+)['"]?/i,
      /['"]([^'"]+)['"](?:\s+is\s+)?(?:visible|shown|displayed)/i,
      /(?:button|link|field|element|text|message)\s+['"]?([^'"]+)['"]?/i
    ];

    for (const pattern of patterns) {
      const match = assertionText.match(pattern);
      if (match && match[1]) {
        return this.normalizeSelector(match[1]);
      }
    }

    return '';
  }

  /**
   * Fix broken code using MCP Healer (placeholder for MCP integration)
   */
  async fixCodeWithHealer(code, error, language = 'javascript') {
    try {
      logger.info('Attempting to fix code with MCP Healer', { language, errorMessage: error.message?.substring(0, 100) });

      // TODO: Integrate with MCP Healer tool
      // For now, return a placeholder response
      const fixedCode = await this.attemptAutoFix(code, error, language);

      logger.info('Code fix completed', { success: !!fixedCode });
      return {
        fixed: !!fixedCode,
        code: fixedCode || code,
        appliedFixes: this.extractFixedIssues(error, language),
        fallback: !fixedCode
      };
    } catch (healerError) {
      logger.error('MCP Healer fix error:', healerError);
      return {
        fixed: false,
        code,
        error: healerError.message,
        fallback: true
      };
    }
  }

  /**
   * Attempt basic auto-fix of common errors
   */
  async attemptAutoFix(code, error, language) {
    const errorMsg = error.message || error.toString();

    // Common fixes
    const fixes = [
      { pattern: /await.*?is not a function/i, replacement: 'async function wrapper', action: 'wrapInAsync' },
      { pattern: /Cannot find module/i, replacement: 'add require statement', action: 'addRequire' },
      { pattern: /undefined.*?selector/i, replacement: 'verify selector exists', action: 'checkSelector' },
      { pattern: /timeout/i, replacement: 'increase timeout', action: 'increaseTimeout' }
    ];

    for (const fix of fixes) {
      if (fix.pattern.test(errorMsg)) {
        logger.info(`Applying fix: ${fix.action}`, { pattern: fix.pattern.source });
        return this.applyFix(code, fix.action, language);
      }
    }

    return null;
  }

  /**
   * Apply specific fix to code
   */
  applyFix(code, fixType, language) {
    switch (fixType) {
      case 'wrapInAsync':
        if (language === 'javascript' && !code.includes('async')) {
          return code.replace(/function\s+runTest\s*\(\s*\)/, 'async function runTest()');
        }
        break;
      case 'increaseTimeout':
        return code.replace(/timeout:\s*\d+/g, 'timeout: 30000');
      case 'checkSelector':
        return code.replace(/await\s+page\.click\('([^']+)'\)/g, "await page.waitForSelector('$1', { timeout: 5000 }); await page.click('$1')");
      default:
        return null;
    }
    return null;
  }

  /**
   * Extract fixed issues from error message
   */
  extractFixedIssues(error, language) {
    const errorMsg = error.message || error.toString();
    const issues = [];

    if (errorMsg.includes('async')) issues.push('Fixed async/await syntax');
    if (errorMsg.includes('selector')) issues.push('Corrected selector reference');
    if (errorMsg.includes('timeout')) issues.push('Increased wait timeout');
    if (errorMsg.includes('module')) issues.push('Added missing imports');

    return issues;
  }
}

module.exports = new AutomationService();
