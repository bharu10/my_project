// src/feature_generator/services/featureService.js
const llmService = require('../../services/llmService');
const scriptService = require('../../testscript_generator/services/scriptService');
const logger = require('../../utils/logger');
const { v4: uuidv4 } = require('uuid');

// Mock database for feature files (will be replaced with actual DB queries)
const featureFilesDb = {};

class FeatureService {
  /**
   * Convert test case steps to Gherkin feature file
   */
  async convertTestCaseToFeature(testCase) {
    try {
      const { title, steps = [], preconditions, expectedResult } = testCase;

      // Validate and sanitize title
      if (!title || typeof title !== 'string' || !title.trim()) {
        throw new Error('Feature title is required and must be a non-empty string');
      }

      let featureText = `Feature: ${title.trim()}\n\n`;

      // Add description/scenario
      featureText += `  Scenario: ${title.trim()}\n`;

      // Add preconditions as Given steps
      if (preconditions && typeof preconditions === 'string' && preconditions.trim()) {
        featureText += `    Given ${this._formatStep(preconditions)}\n`;
      }

      // Add test steps as When/Then steps
      if (Array.isArray(steps) && steps.length > 0) {
        steps.forEach((step, index) => {
          if (!step) return; // Skip empty steps
          
          const stepText = typeof step === 'string' ? step : step.action || step;
          if (!stepText || typeof stepText !== 'string' || !stepText.trim()) return;
          
          if (index === 0) {
            // First step is "When"
            featureText += `    When ${this._formatStep(stepText)}\n`;
          } else if (index === steps.length - 1) {
            // Last step is "Then"
            featureText += `    Then ${this._formatStep(stepText)}\n`;
          } else {
            // Middle steps are "And"
            featureText += `    And ${this._formatStep(stepText)}\n`;
          }
        });
      }

      // Add expected result as final Then
      if (expectedResult && typeof expectedResult === 'string' && expectedResult.trim()) {
        featureText += `    Then ${this._formatStep(expectedResult)}\n`;
      }

      return featureText;
    } catch (error) {
      logger.error('Error converting test case to feature:', error);
      throw error;
    }
  }

  /**
   * Convert raw step text to Gherkin feature file
   */
  async convertStepsToFeature({ title, stepsText, preconditions, expectedResult }) {
    try {
      const steps = typeof stepsText === 'string'
        ? stepsText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
        : Array.isArray(stepsText)
          ? stepsText
          : [];

      if (!steps.length) {
        throw new Error('No valid test steps provided');
      }

      // Use provided title or generate default
      const featureTitle = (title && title.trim()) ? title.trim() : 'Feature from Test Steps';

      return this.convertTestCaseToFeature({
        title: featureTitle,
        steps,
        preconditions: preconditions || '',
        expectedResult: expectedResult || ''
      });
    } catch (error) {
      logger.error('Error converting step text to feature:', error);
      throw error;
    }
  }

  /**
   * Generate test scripts from Gherkin feature file
   */
  async generateScriptsFromFeature(featureText, framework, language) {
    try {
      logger.info('Generating scripts from feature file', {
        framework,
        language,
        featureLength: featureText.length
      });

      // Call LLM to generate scripts from feature file
      const generatedScripts = await llmService.generateScriptsFromFeature(
        featureText,
        framework,
        language
      );

      // Normalize script format
      const scripts = Array.isArray(generatedScripts)
        ? generatedScripts
        : [generatedScripts];

      // Map to script objects
      return scripts.map(script => ({
        id: uuidv4(),
        scriptText: typeof script === 'string' ? script : script.scriptText,
        framework,
        language,
        format: this._getScriptFormat(framework),
        generatedFrom: 'featureFile',
        createdAt: new Date().toISOString()
      }));
    } catch (error) {
      logger.error('Error generating scripts from feature:', error);
      throw error;
    }
  }

  /**
   * Get feature file for a story (mock implementation)
   */
  async getFeatureFileForStory(storyId, userId) {
    try {
      const key = `${userId}:${storyId}`;
      const featureFile = featureFilesDb[key];

      if (!featureFile) {
        return null;
      }

      return featureFile;
    } catch (error) {
      logger.error('Error fetching feature file:', error);
      throw error;
    }
  }

  /**
   * Get all feature files for user (mock implementation)
   */
  async getFeatureFilesForUser(userId, limit = 10, offset = 0) {
    try {
      const userFeatures = Object.entries(featureFilesDb)
        .filter(([key]) => key.startsWith(`${userId}:`))
        .slice(offset, offset + limit)
        .map(([, value]) => value);

      const total = Object.keys(featureFilesDb).filter(key =>
        key.startsWith(`${userId}:`)
      ).length;

      return {
        featureFiles: userFeatures,
        total
      };
    } catch (error) {
      logger.error('Error fetching feature files for user:', error);
      throw error;
    }
  }

  /**
   * Save feature file
   */
  async saveFeatureFile(storyId, userId, featureText, testCaseId) {
    try {
      const featureId = uuidv4();
      const key = `${userId}:${storyId}`;

      const featureFile = {
        id: featureId,
        storyId,
        testCaseId,
        userId,
        featureText,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      featureFilesDb[key] = featureFile;

      logger.info('Feature file saved', {
        storyId,
        featureId,
        userId
      });

      return featureFile;
    } catch (error) {
      logger.error('Error saving feature file:', error);
      throw error;
    }
  }

  /**
   * Delete feature file
   */
  async deleteFeatureFile(featureId, userId) {
    try {
      const key = Object.keys(featureFilesDb).find(
        k => featureFilesDb[k].id === featureId && featureFilesDb[k].userId === userId
      );

      if (!key) {
        return false;
      }

      delete featureFilesDb[key];

      logger.info('Feature file deleted', {
        featureId,
        userId
      });

      return true;
    } catch (error) {
      logger.error('Error deleting feature file:', error);
      throw error;
    }
  }

  /**
   * Format step text by cleaning up
   */
  _formatStep(stepText) {
    if (!stepText) {
      return '';
    }

    if (typeof stepText !== 'string') {
      return String(stepText).trim();
    }

    // Remove leading/trailing whitespace
    let text = stepText.trim();
    if (!text) {
      return '';
    }

    // Remove "the", "a", "an" if they're at the beginning
    text = text.replace(/^(the|a|an)\s+/i, '');
    
    // Ensure first letter is lowercase for step text (unless it's a proper noun)
    return text.charAt(0).toLowerCase() + text.slice(1);
  }

  /**
   * Build prompt for LLM to generate scripts from feature
   */
  _buildFeatureToScriptPrompt(featureText, framework, language) {
    return `
You are an expert test automation engineer. 

Convert the following Gherkin Feature file into a working ${framework} test script in ${language}.

Feature File:
${featureText}

Generate a complete, executable ${framework} test script in ${language} that implements these scenarios.
Include:
1. All necessary imports and setup
2. Page Object Model / test helpers if applicable
3. Complete test implementation
4. Proper assertions and error handling
5. Valid syntax that can be run immediately

Return ONLY the test script code, no explanations.
`;
  }

  /**
   * Get script format based on framework
   */
  _getScriptFormat(framework) {
    const formats = {
      cypress: '.cy.js',
      playwright: '.spec.ts',
      selenium: '.test.js',
      pytest: '.py'
    };
    return formats[framework.toLowerCase()] || '.js';
  }
}

module.exports = new FeatureService();
