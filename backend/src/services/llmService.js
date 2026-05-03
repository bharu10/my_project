// src/services/llmService.js
const logger = require('../utils/logger');

let groqClient;
let openaiClient;

const initializeLLM = () => {
  const provider = process.env.LLM_PROVIDER || 'groq';
  const apiKey = provider === 'groq' 
    ? process.env.GROQ_API_KEY 
    : (provider === 'azure' ? process.env.AZURE_OPENAI_KEY : process.env.OPENAI_API_KEY);

  if (!apiKey) {
    logger.warn(`⚠️  No API key found for ${provider} provider. Ensure ${provider.toUpperCase()}_API_KEY is set in .env`);
  }
  
  if (provider === 'groq') {
    // Initialize Groq client
    const Groq = require('groq-sdk');
    groqClient = new Groq({
      apiKey: process.env.GROQ_API_KEY
    });
    logger.info(`✅ Initialized Groq LLM provider with model: ${process.env.GROQ_MODEL}`);
  } else if (provider === 'azure') {
    // Azure OpenAI
    const { AzureOpenAI } = require('@azure/openai');
    openaiClient = new AzureOpenAI({
      apiKey: process.env.AZURE_OPENAI_KEY,
      apiVersion: process.env.AZURE_OPENAI_API_VERSION || '2024-02-01',
      baseURL: `${process.env.AZURE_OPENAI_ENDPOINT}`,
      defaultQuery: { 'api-version': process.env.AZURE_OPENAI_API_VERSION || '2024-02-01' }
    });
    logger.info('✅ Initialized Azure OpenAI provider');
  } else {
    // Standard OpenAI
    const { Configuration, OpenAIApi } = require('openai');
    openaiClient = new OpenAIApi(
      new Configuration({
        apiKey: process.env.OPENAI_API_KEY
      })
    );
    logger.info('✅ Initialized OpenAI provider');
  }
};

// Initialize on service load
if (!groqClient && !openaiClient) {
  initializeLLM();
}

class LLMService {
  /**
   * Generate test cases using LLM
   * @param {string} title - User story title
   * @param {string} description - User story description
   * @param {array} acceptanceCriteria - Acceptance criteria list
   * @param {object} ragContext - RAG context (optional)
   * @param {number} generationCount - Number of test cases to generate (default: 5)
   */
  async generateTestCases(title, description, acceptanceCriteria, ragContext = null, generationCount = 5) {
    try {
      logger.info(`\n${'='.repeat(80)}`);
      logger.info(`🚀 LLMService.generateTestCases ENTRY`);
      logger.info(`Received parameters:`, {
        generationCount: generationCount,
        type: typeof generationCount,
        title: title.substring(0, 50),
        hasRAGContext: !!ragContext
      });
      logger.info(`${'='.repeat(80)}\n`);
      
      const parsedCount = parseInt(generationCount, 10) || 5;
      logger.info(`🔍 LLMService.generateTestCases called`, {
        generationCountRaw: generationCount,
        generationCountParsed: parsedCount,
        generationCountType: typeof generationCount
      });
      const provider = process.env.LLM_PROVIDER || 'groq';
      
      // Ensure LLM is initialized
      if (provider === 'groq' && !groqClient) {
        initializeLLM();
      } else if (!provider === 'groq' && !openaiClient) {
        initializeLLM();
      }

      // Validate provider configuration
      if (provider === 'groq' && !process.env.GROQ_API_KEY) {
        throw new Error('GROQ_API_KEY not found in environment variables');
      }

      const prompt = this.buildPrompt(title, description, acceptanceCriteria, ragContext, parsedCount);

      logger.info(`📝 PROMPT BUILT for count=${parsedCount}:`, {
        promptContainsCount: prompt.includes(`EXACTLY ${parsedCount}`),
        promptLength: prompt.length,
        countInPrompt: prompt.match(/EXACTLY (\d+)/)?.[1]
      });

      let response;
      
      if (provider === 'groq') {
        // Use Groq
        response = await groqClient.chat.completions.create({
          model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'system',
              content: `You are an expert QA engineer. Generate EXACTLY ${parsedCount} test cases. It is CRITICAL that the JSON array contains EXACTLY ${parsedCount} elements. The array length MUST equal ${parsedCount}. Do not exceed this number. Do not fall short.`
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.2,
          max_tokens: 4000
        });
        
        const content = this._extractCompletionContent(response, provider);
        logger.info(`📡 RAW LLM RESPONSE received from Groq`, { 
          contentLength: content.length,
          preview: content.substring(0, 200)
        });
        
        // Count how many testCases the LLM actually returned
        const testCaseCountInResponse = (content.match(/"title":/g) || []).length;
        logger.info(`🔢 LLM returned JSON with ~${testCaseCountInResponse} test cases (requested: ${parsedCount})`);
        
        logger.info(`🔍 Calling parseResponse with parsedCount=${parsedCount}`);
        const testCases = this.parseResponse(content, parsedCount);
        logger.info(`✅ Generated ${testCases.length}/${parsedCount} test cases`);
        return testCases;
      } else {
        // Use OpenAI or Azure OpenAI
        response = await openaiClient.createChatCompletion({
          model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: 'You are an expert QA engineer with 15+ years of experience. Generate comprehensive test cases in valid JSON format.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.5,
          max_tokens: 2000
        });

        const content = this._extractCompletionContent(response, provider);
        logger.info(`🔍 Calling parseResponse with generationCount=${generationCount}, parsedCount should be used`);
        const testCases = this.parseResponse(content, parsedCount);
        logger.info(`Generated ${testCases.length}/${parsedCount} test cases via OpenAI`);
        return testCases;
      }
    } catch (error) {
      logger.error('LLM generation error:', error.message);
      throw {
        code: 'TEST_CASE_GENERATION_ERROR',
        message: `Failed to generate test cases: ${error.message}`,
        statusCode: 500
      };
    }
  }

  /**
   * Build prompt for LLM
   */
  buildPrompt(title, description, acceptanceCriteria, ragContext = null, generationCount = 5) {
    const criteriaList = acceptanceCriteria
      .map((ac, idx) => `${idx + 1}. ${ac}`)
      .join('\n');

    let prompt = `⚠️ CRITICAL MANDATORY REQUIREMENT ⚠️

You MUST generate EXACTLY ${generationCount} test cases. Not ${generationCount - 1}. Not ${generationCount + 1}. EXACTLY ${generationCount}.

Generate test cases for the following user story:

Title: ${title}
Description: ${description}

Acceptance Criteria:
${criteriaList}

Your task:
1. Generate EXACTLY ${generationCount} comprehensive test cases
2. Each test case must cover positive/negative/edge scenarios
3. Return ONLY valid JSON format (no explanation, no extra text)
4. The "testCases" array MUST contain exactly ${generationCount} elements
5. If you cannot generate ${generationCount} unique cases, repeat or synthesize new ones

Expected JSON structure:
{
  "testCases": [
    {
      "title": "descriptive test case title",
      "preconditions": "required setup",
      "steps": [
        {"number": 1, "action": "perform action", "expectedResult": "expected outcome"}
      ],
      "testData": {"key": "value"},
      "expectedResult": "final expected state",
      "scenarioType": "POSITIVE",
      "acceptanceCriteriaMapping": [0, 1],
      "confidenceScore": 85
    }
  ]
}

🔴 MANDATORY: You MUST return exactly ${generationCount} test case objects in the array.
🔴 MANDATORY: The testCases array length MUST equal ${generationCount}.
🔴 MANDATORY: Do not generate more or fewer than ${generationCount} cases.

Generate exactly ${generationCount} test cases now:`;

    // Add RAG context if available
    if (ragContext && ragContext.items && ragContext.items.length > 0) {
      const contextSection = this.buildRAGContextSection(ragContext);
      prompt = `Here are some relevant test cases from similar user stories that you can use as examples for patterns and best practices:

${contextSection}

${prompt}

Use these examples as inspiration for generating comprehensive test cases, but adapt them to the current user story. Focus on the unique aspects of this story while learning from the proven patterns in the examples.`;
    }

    return prompt;
  }

  /**
   * Build RAG context section for the prompt
   */
  buildRAGContextSection(ragContext) {
    return ragContext.items.map((item, index) => {
      let contextText = `Example ${index + 1}: ${item.title}`;

      if (item.content) {
        // Include relevant parts of the test case
        const contentPreview = item.content.substring(0, 300);
        contextText += `\nContent: ${contentPreview}${item.content.length > 300 ? '...' : ''}`;
      }

      if (item.testCase && item.testCase.scenarioType) {
        contextText += `\nType: ${item.testCase.scenarioType}`;
      }

      return contextText;
    }).join('\n\n');
  }

  /**
   * Parse LLM response and enforce count
   */
  parseResponse(content, targetCount = 5) {
    try {
      if (!content || typeof content !== 'string') {
        throw new Error('No text content available to parse');
      }

      const extractJsonCandidate = (text) => {
        const arrayMatch = text.match(/\[[\s\S]*\]/);
        const objectMatch = text.match(/\{[\s\S]*\}/);

        if (arrayMatch && (!objectMatch || arrayMatch.index <= objectMatch.index)) {
          return arrayMatch[0];
        }

        if (objectMatch) {
          return objectMatch[0];
        }

        return text;
      };

      const rawCandidate = extractJsonCandidate(content.trim());
      let parsed;

      try {
        parsed = JSON.parse(rawCandidate);
      } catch (parseError) {
        // Fallback: try to parse the full content body if JSON candidate extraction failed
        parsed = JSON.parse(content);
      }

      let testCases = [];

      if (Array.isArray(parsed)) {
        testCases = parsed;
      } else if (parsed?.testCases && Array.isArray(parsed.testCases)) {
        testCases = parsed.testCases;
      } else if (parsed?.data && Array.isArray(parsed.data)) {
        testCases = parsed.data;
      } else if (parsed?.output && Array.isArray(parsed.output)) {
        testCases = parsed.output;
      } else if (parsed?.response && Array.isArray(parsed.response)) {
        testCases = parsed.response;
      } else {
        const arrayValue = Object.values(parsed).find(value => Array.isArray(value));
        if (Array.isArray(arrayValue)) {
          testCases = arrayValue;
        }
      }

      if (!Array.isArray(testCases)) {
        testCases = [];
      }

      const parsedTargetCount = parseInt(targetCount, 10);
      let validatedCount = 5;
      if (!isNaN(parsedTargetCount) && parsedTargetCount >= 1 && parsedTargetCount <= 20) {
        validatedCount = parsedTargetCount;
      } else if (targetCount !== undefined && targetCount !== null && targetCount !== 5) {
        logger.error(`🔴 CRITICAL: targetCount is invalid: ${targetCount} (type: ${typeof targetCount})`);
      }

      logger.info(`🔍 parseResponse ENTRY-DEBUG:`, {
        targetCount,
        targetCountType: typeof targetCount,
        parsedInt: parsedTargetCount,
        isNaN: isNaN(parsedTargetCount),
        validatedCount,
        testCasesFound: testCases.length
      });

      logger.info(`📊 parseResponse VALIDATION:`, {
        targetCountIsUndefined: targetCount === undefined,
        targetCountIsNull: targetCount === null,
        effectiveTargetCount: validatedCount,
        willTrim: testCases.length > validatedCount
      });

      if (testCases.length > validatedCount) {
        logger.warn(`⚠️  Parsed ${testCases.length} test cases, TRIMMING to ${validatedCount}`);
        const beforeTrim = testCases.map(tc => tc.title || JSON.stringify(tc).substring(0, 120));
        testCases = testCases.slice(0, validatedCount);
        logger.info(`✅ TRIMMED from ${beforeTrim.length} to ${validatedCount}: [${beforeTrim.join(', ')}]`);
      } else if (testCases.length < validatedCount) {
        logger.error(`🔴 CRITICAL: Generated only ${testCases.length} test cases, but requested ${validatedCount}`);
        logger.warn(`⚠️  Cannot pad - insufficient cases generated by LLM`);
      }

      logger.info(`✅ parseResponse FINAL: Returning ${testCases.length} test cases (target was: ${validatedCount})`);
      if (testCases.length !== validatedCount) {
        logger.error(`🔴 COUNT MISMATCH IN parseResponse: ${testCases.length} !== ${validatedCount}`);
      }
      return testCases;
    } catch (error) {
      logger.error('Response parsing error:', error, {
        contentSnippet: content ? content.substring(0, 500) : 'no content'
      });
      return [];
    }
  }

  /**
   * Generate test scripts using LLM
   */
  async generateScripts(title, description, acceptanceCriteria, options = {}) {
    try {
      const provider = process.env.LLM_PROVIDER || 'groq';
      const framework = options.framework || 'cypress';
      const language = options.language || (framework === 'pytest' ? 'python' : 'javascript');
      
      // Check if LLM provider is configured
      const hasGroqKey = process.env.GROQ_API_KEY;
      const hasOpenAIKey = process.env.OPENAI_API_KEY;
      const hasAzureKey = process.env.AZURE_OPENAI_KEY;
      
      if (!hasGroqKey && !hasOpenAIKey && !hasAzureKey) {
        logger.warn('No LLM API keys configured, returning empty scripts for fallback');
        return [];
      }
      
      if (!groqClient && !openaiClient) {
        initializeLLM();
      }

      const prompt = this.buildScriptPrompt(title, description, acceptanceCriteria, framework, language);

      let response;
      
      if (provider === 'groq' && hasGroqKey) {
        response = await groqClient.chat.completions.create({
          model: process.env.GROQ_MODEL || 'mixtral-8x7b-32768',
          messages: [
            {
              role: 'system',
              content: `You are an expert test automation engineer. Generate ${framework} test scripts in ${language} format. Return valid JSON only.`
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.5,
          max_tokens: 3000
        });
        
        const content = response.choices[0].message.content;
        logger.info(`Generated scripts via Groq for ${framework}`, { model: process.env.GROQ_MODEL });
        const scripts = this.parseScriptResponse(content, framework, language);
        logger.info(`Generated ${scripts.length} scripts`);
        return scripts;
      } else if ((hasOpenAIKey || hasAzureKey)) {
        response = await openaiClient.createChatCompletion({
          model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: `You are an expert test automation engineer. Generate ${framework} test scripts in ${language} format. Return valid JSON only.`
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.5,
          max_tokens: 3000
        });

        const content = response.data.choices[0].message.content;
        const scripts = this.parseScriptResponse(content, framework, language);
        logger.info(`Generated ${scripts.length} scripts`);
        return scripts;
      } else {
        logger.warn('LLM provider not properly configured', { provider, hasGroqKey, hasOpenAIKey, hasAzureKey });
        return [];
      }
    } catch (error) {
      logger.error('Script generation error:', error.message);
      throw {
        code: 'SCRIPT_GENERATION_ERROR',
        message: `Failed to generate scripts: ${error.message}`,
        statusCode: 500
      };
    }
  }

  /**
   * Generate test scripts from a Gherkin feature file
   */
  async generateScriptsFromFeature(featureText, framework = 'cypress', language = 'javascript') {
    try {
      const prompt = this.buildFeatureScriptPrompt(featureText, framework, language);
      return this._executeScriptGeneration(prompt, framework, language);
    } catch (error) {
      logger.error('Feature-based script generation error:', error.message);
      throw {
        code: 'FEATURE_SCRIPT_GENERATION_ERROR',
        message: `Failed to generate scripts from feature file: ${error.message}`,
        statusCode: 500
      };
    }
  }

  /**
   * Execute script generation for a prepared prompt
   */
  async _executeScriptGeneration(prompt, framework, language) {
    try {
      const provider = process.env.LLM_PROVIDER || 'groq';
      const hasGroqKey = process.env.GROQ_API_KEY;
      const hasOpenAIKey = process.env.OPENAI_API_KEY;
      const hasAzureKey = process.env.AZURE_OPENAI_KEY;

      if (!hasGroqKey && !hasOpenAIKey && !hasAzureKey) {
        logger.warn('No LLM API keys configured, returning empty scripts for fallback');
        return [];
      }

      if (!groqClient && !openaiClient) {
        initializeLLM();
      }

      let response;

      if (provider === 'groq' && hasGroqKey) {
        response = await groqClient.chat.completions.create({
          model: process.env.GROQ_MODEL || 'mixtral-8x7b-32768',
          messages: [
            {
              role: 'system',
              content: `You are an expert test automation engineer. Generate ${framework} test scripts in ${language} format. Return valid JSON only.`
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.5,
          max_tokens: 3000
        });

        const content = response.choices[0].message.content;
        logger.info(`Generated scripts via Groq for ${framework}`, { model: process.env.GROQ_MODEL });
        const scripts = this.parseScriptResponse(content, framework, language);
        logger.info(`Generated ${scripts.length} scripts`);
        return scripts;
      } else if (hasOpenAIKey || hasAzureKey) {
        response = await openaiClient.createChatCompletion({
          model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: `You are an expert test automation engineer. Generate ${framework} test scripts in ${language} format. Return valid JSON only.`
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.5,
          max_tokens: 3000
        });

        const content = response.data.choices[0].message.content;
        const scripts = this.parseScriptResponse(content, framework, language);
        logger.info(`Generated ${scripts.length} scripts`);
        return scripts;
      } else {
        logger.warn('LLM provider not properly configured', { provider, hasGroqKey, hasOpenAIKey, hasAzureKey });
        return [];
      }
    } catch (error) {
      logger.error('Script execution error:', error.message);
      throw {
        code: 'SCRIPT_EXECUTION_ERROR',
        message: `Failed to execute script generation: ${error.message}`,
        statusCode: 500
      };
    }
  }

  /**
   * Build prompt for script generation from a feature file
   */
  buildFeatureScriptPrompt(featureText, framework, language) {
    const frameworkGuide = {
      cypress: 'Use Cypress best practices: describe/it blocks, page objects pattern recommended',
      playwright: 'Use Playwright best practices: test fixture, expect assertions',
      selenium: 'Use Selenium WebDriver best practices: POM, wait strategies',
      pytest: 'Use pytest framework: fixtures, assert statements, parametrization'
    }[framework] || 'Use industry best practices';

    const languageGuide = {
      javascript: 'Use ES6+ syntax, async/await, const/let, arrow functions',
      typescript: 'Use TypeScript with strict types, interfaces, async/await, proper type annotations',
      python: 'Use Python 3.8+, with proper indentation, docstrings, type hints',
      java: 'Use Java 11+, with packages, proper class structure, try-catch for exceptions',
      csharp: 'Use C# 9+, with namespaces, async/await, proper error handling',
      ruby: 'Use Ruby 2.7+, with proper indentation, symbols, RSpec conventions where applicable',
      go: 'Use Go 1.16+, with proper error handling, goroutines where applicable'
    }[language] || 'Use best practices for the target language';

    return `Generate a test script for the following Gherkin feature file:

${featureText}

Framework: ${framework}
Language: ${language}

Guidelines:
${frameworkGuide}
${languageGuide}
Include setup/teardown
Add meaningful comments
Make it runnable and syntactically correct
Output ONLY valid ${language} code

Return ONLY valid JSON:
{
  "scripts": [
    {
      "name": "script name",
      "scriptText": "complete runnable code in ${language}",
      "language": "${language}",
      "framework": "${framework}",
      "confidence": 85
    }
  ]
}`;
  }

  /**
   * Get LLM model info
   */
  buildScriptPrompt(title, description, acceptanceCriteria, framework, language) {
    const criteriaList = acceptanceCriteria
      .map((ac, idx) => `${idx + 1}. ${ac}`)
      .join('\n');

    const frameworkGuide = {
      cypress: 'Use Cypress best practices: describe/it blocks, page objects pattern recommended',
      playwright: 'Use Playwright best practices: test fixture, expect assertions',
      selenium: 'Use Selenium WebDriver best practices: POM, wait strategies',
      pytest: 'Use pytest framework: fixtures, assert statements, parametrization'
    }[framework] || 'Use industry best practices';

    const languageGuide = {
      javascript: 'Use ES6+ syntax, async/await, const/let, arrow functions',
      typescript: 'Use TypeScript with strict types, interfaces, async/await, proper type annotations',
      python: 'Use Python 3.8+, with proper indentation, docstrings, type hints',
      java: 'Use Java 11+, with packages, proper class structure, try-catch for exceptions',
      csharp: 'Use C# 9+, with namespaces, async/await, proper error handling',
      ruby: 'Use Ruby 2.7+, with proper indentation, symbols, RSpec conventions where applicable',
      go: 'Use Go 1.16+, with proper error handling, goroutines where applicable'
    }[language] || 'Use best practices for the target language';

    return `Generate a test script for:

Title: ${title}
Description: ${description}

Framework: ${framework}
Language: ${language}

Acceptance Criteria:
${criteriaList}

Guidelines:
${frameworkGuide}
${languageGuide}
Include setup/teardown
Add meaningful comments
Make it runnable and syntactically correct
Output ONLY valid ${language} code

Return ONLY valid JSON:
{
  "scripts": [
    {
      "name": "script name",
      "scriptText": "complete runnable code in ${language}",
      "language": "${language}",
      "framework": "${framework}",
      "confidence": 85
    }
  ]
}`;
  }

  /**
   * Parse script response from LLM
   */
  parseScriptResponse(content, framework, language) {
    try {
      if (!content || typeof content !== 'string') {
        logger.warn('Empty or invalid content returned from LLM', { framework, language });
        return [];
      }

      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        logger.warn('No JSON found in script response, returning fallback');
        return [{
          name: `${framework} script`,
          scriptText: content,
          language,
          framework,
          confidence: 50
        }];
      }

      const parsed = JSON.parse(jsonMatch[0]);
      const rawScripts = parsed.scripts || [];

      if (rawScripts.length > 0) {
        return rawScripts.map(s => ({
          name: s.name || `${framework} script`,
          scriptText: s.scriptText || s.script_text || '',
          language,
          framework,
          confidence: s.confidence || 75
        }));
      }

      if (parsed.scriptText || parsed.script_text || parsed.code) {
        return [{
          name: parsed.name || `${framework} script`,
          scriptText: parsed.scriptText || parsed.script_text || parsed.code || content,
          language,
          framework,
          confidence: parsed.confidence || 75
        }];
      }

      if (typeof parsed === 'string' && parsed.trim()) {
        return [{
          name: `${framework} script`,
          scriptText: parsed,
          language,
          framework,
          confidence: 50
        }];
      }

      logger.warn('Parsed JSON did not contain scripts or script text, returning fallback content');
      return [{
        name: `${framework} script`,
        scriptText: content,
        language,
        framework,
        confidence: 50
      }];
    } catch (error) {
      logger.error('Script response parsing error:', error);
      return [{
        name: `${framework} script`,
        scriptText: content || '',
        language,
        framework,
        confidence: 50
      }];
    }
  }

  _extractCompletionContent(response, provider) {
    if (!response) {
      return '';
    }

    if (provider === 'groq') {
      if (response?.choices?.[0]?.message?.content) {
        return response.choices[0].message.content;
      }
      if (response?.output?.[0]?.content?.[0]?.text) {
        return response.output[0].content[0].text;
      }
      if (typeof response?.output_text === 'string') {
        return response.output_text;
      }
    }

    if (response?.data?.choices?.[0]?.message?.content) {
      return response.data.choices[0].message.content;
    }

    if (response?.choices?.[0]?.message?.content) {
      return response.choices[0].message.content;
    }

    if (typeof response?.output_text === 'string') {
      return response.output_text;
    }

    return '';
  }

  /**
   * Get LLM model info
   */
  async getModelInfo() {
    return {
      model: process.env.LLM_MODEL || 'gpt-3.5-turbo',
      provider: process.env.AZURE_OPENAI_KEY ? 'Azure OpenAI' : 'OpenAI'
    };
  }
}

module.exports = new LLMService();
