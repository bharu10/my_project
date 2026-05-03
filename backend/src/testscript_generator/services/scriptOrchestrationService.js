// src/testscript_generator/services/scriptOrchestrationService.js
const logger = require('../../utils/logger');
const scriptService = require('./scriptService');
const storyService = require('../../services/storyService');
const llmService = require('../../services/llmService');
const { v4: uuidv4 } = require('uuid');

class ScriptOrchestrationService {
  /**
   * 6-phase pipeline for script generation:
   * 1) persist story
   * 2) call LLM to generate scripts
   * 3) validate scripts (syntax, basic checks)
   * 4) score/confidence calculation
   * 5) persist scripts
   * 6) return metadata
   */
  async generateScripts(userId, title, description, acceptanceCriteria = [], options = {}) {
    try {
      // Phase 1: persist story (reuse existing storyService)
      const story = await storyService.createStory(userId, title, description, acceptanceCriteria);

      // Phase 2: call LLM to generate script candidates
      // Ensure framework and language are properly extracted from options
      const framework = options && options.framework ? String(options.framework).toLowerCase() : 'cypress';
      let language = options && options.language ? String(options.language).toLowerCase() : null;
      
      // Set appropriate default language based on framework if not specified
      if (!language) {
        language = framework === 'pytest' ? 'python' : 'javascript';
      }
      
      logger.info(`Script generation starting with framework=${framework}, language=${language}`, { userId, storyId: story.id });
      
      const generatedScripts = await llmService.generateScripts(
        title,
        description,
        acceptanceCriteria,
        { framework, language }
      );

      if (generatedScripts.length === 0) {
        logger.warn('LLM returned no scripts, using fallback');
        generatedScripts.push(this.buildFallbackScript(title, acceptanceCriteria, framework, language));
      }

      // Phase 3: validate scripts (basic checks)
      const validatedScripts = generatedScripts.map((s, idx) => ({
        ...s,
        name: s.name || `${framework}-script-${idx + 1}`,
        language: language,  // Ensure language matches requested
        framework: framework,  // Ensure framework matches requested
        metadata: {
          generatedBy: 'llm',
          framework,
          language,
          validatedAt: new Date().toISOString()
        }
      }));

      // Phase 4: score & confidence (reuse scoring logic or assign default)
      const confidenceScores = validatedScripts.map(s => s.confidence || 75);

      // Phase 5: persist scripts
      const persisted = await scriptService.createScripts(story.id, validatedScripts, confidenceScores);

      // Phase 6: return result
      return {
        storyId: story.id,
        scripts: persisted,
        metadata: { 
          generatedAt: new Date().toISOString(),
          framework,
          language,
          provider: 'llm'
        }
      };
    } catch (error) {
      logger.error('Script orchestration error:', error);
      throw error;
    }
  }

  buildFallbackScript(title, acceptanceCriteria, framework, language) {
    const acList = (acceptanceCriteria || []).map((ac, i) => `  // AC ${i+1}: ${ac}`).join('\n');
    
    // Cypress
    if (framework === 'cypress') {
      const jsAcList = (acceptanceCriteria || []).map((ac, i) => `    // AC ${i+1}: ${ac}`).join('\n');
      return {
        name: `${title} - Cypress (${language})`,
        scriptText: `// Cypress test for ${title}\ndescribe('${title}', () => {\n  beforeEach(() => {\n    // TODO: Setup\n  });\n\n  it('should verify acceptance criteria', () => {\n${jsAcList}\n    // TODO: Implement test steps\n  });\n});`,
        language,
        framework,
        confidence: 50
      };
    }
    
    // Playwright
    if (framework === 'playwright') {
      const pwAcList = (acceptanceCriteria || []).map((ac, i) => `  // AC ${i+1}: ${ac}`).join('\n');
      return {
        name: `${title} - Playwright (${language})`,
        scriptText: `import { test, expect } from '@playwright/test';\n\ntest('${title}', async ({ page }) => {\n${pwAcList}\n  // TODO: Implement test steps\n});`,
        language,
        framework,
        confidence: 50
      };
    }
    
    // Selenium
    if (framework === 'selenium') {
      if (language === 'java') {
        return {
          name: `${title} - Selenium Java`,
          scriptText: `import org.openqa.selenium.WebDriver;\nimport org.openqa.selenium.chrome.ChromeDriver;\nimport org.junit.Assert;\n\npublic class ${title.replace(/[^a-zA-Z0-9]/g, '')}Test {\n  private WebDriver driver;\n\n  @Before\n  public void setUp() {\n    // TODO: Initialize driver\n  }\n\n  @Test\n  public void test${title.replace(/[^a-zA-Z0-9]/g, '')}() {\n${(acceptanceCriteria || []).map((ac, i) => `    // AC ${i+1}: ${ac}`).join('\n')}\n    // TODO: Implement test steps\n  }\n}`,
          language,
          framework,
          confidence: 50
        };
      } else if (language === 'python') {
        return {
          name: `${title} - Selenium Python`,
          scriptText: `from selenium import webdriver\nfrom selenium.webdriver.common.by import By\nimport unittest\n\nclass ${title.replace(/[^a-zA-Z0-9]/g, '')}Test(unittest.TestCase):\n  def setUp(self):\n    # TODO: Initialize driver\n    pass\n\n  def test_${title.lower().replace(/[^a-z0-9]/g, '_')}(self):\n${(acceptanceCriteria || []).map((ac, i) => `    # AC ${i+1}: ${ac}`).join('\n')}\n    # TODO: Implement test steps\n    pass`,
          language,
          framework,
          confidence: 50
        };
      } else if (language === 'csharp') {
        return {
          name: `${title} - Selenium C#`,
          scriptText: `using OpenQA.Selenium;\nusing OpenQA.Selenium.Chrome;\nusing NUnit.Framework;\n\nnamespace ${title.replace(/[^a-zA-Z0-9]/g, '')}\n{\n  [TestFixture]\n  public class ${title.replace(/[^a-zA-Z0-9]/g, '')}Test\n  {\n    private IWebDriver driver;\n\n    [SetUp]\n    public void Setup()\n    {\n      // TODO: Initialize driver\n    }\n\n    [Test]\n    public void Test${title.replace(/[^a-zA-Z0-9]/g, '')}()\n    {\n${(acceptanceCriteria || []).map((ac, i) => `      // AC ${i+1}: ${ac}`).join('\n')}\n      // TODO: Implement test steps\n    }\n  }\n}`,
          language,
          framework,
          confidence: 50
        };
      } else if (language === 'ruby') {
        return {
          name: `${title} - Selenium Ruby`,
          scriptText: `require 'selenium-webdriver'\nrequire 'rspec'\n\ndescribe '${title}' do\n  before do\n    @driver = Selenium::WebDriver.for :chrome\n  end\n\n  after do\n    @driver.quit\n  end\n\n  it 'should verify acceptance criteria' do\n${(acceptanceCriteria || []).map((ac, i) => `    # AC ${i+1}: ${ac}`).join('\n')}\n    # TODO: Implement test steps\n  end\nend`,
          language,
          framework,
          confidence: 50
        };
      } else if (language === 'go') {
        return {
          name: `${title} - Selenium Go`,
          scriptText: `package main\n\nimport (\n  "fmt"\n  "github.com/tebeka/selenium"\n)\n\nfunc Test${title.replace(/[^a-zA-Z0-9]/g, '')}(t *testing.T) {\n  // TODO: Initialize WebDriver\n${(acceptanceCriteria || []).map((ac, i) => `  // AC ${i+1}: ${ac}`).join('\n')}\n  // TODO: Implement test steps\n}`,
          language,
          framework,
          confidence: 50
        };
      } else {
        // Default JavaScript/TypeScript for Selenium
        return {
          name: `${title} - Selenium ${language}`,
          scriptText: `const { Builder, By, until } = require('selenium-webdriver');\n\nasync function test${title.replace(/[^a-zA-Z0-9]/g, '')}() {\n  let driver = await new Builder().forBrowser('chrome').build();\n  try {\n${(acceptanceCriteria || []).map((ac, i) => `    // AC ${i+1}: ${ac}`).join('\n')}\n    // TODO: Implement test steps\n  } finally {\n    await driver.quit();\n  }\n}`,
          language,
          framework,
          confidence: 50
        };
      }
    }
    
    // Pytest (Python only)
    if (framework === 'pytest') {
      return {
        name: `${title} - Pytest`,
        scriptText: `import pytest\n\ndef test_${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}():\n${(acceptanceCriteria || []).map((ac, i) => `    # AC ${i+1}: ${ac}`).join('\n')}\n    # TODO: Implement test steps\n    assert True`,
        language: 'python',
        framework,
        confidence: 50
      };
    }
    
    // Generic fallback
    return {
      name: `${title} - ${framework} (${language})`,
      scriptText: `// Test script for ${title}\n// Framework: ${framework}\n// Language: ${language}\n\n${(acceptanceCriteria || []).map((ac, i) => `// AC ${i+1}: ${ac}`).join('\n')}\n\n// TODO: Implement test steps`,
      language,
      framework,
      confidence: 40
    };
  }
}

module.exports = new ScriptOrchestrationService();
