// src/services/importService.js
const ExcelJS = require('exceljs');
const KnowledgeDocument = require('../rag_pipeline/models/knowledgeDocument');
const logger = require('../utils/logger');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

/**
 * Import Service for ingesting Excel test cases to MongoDB
 */
class ImportService {
  constructor() {
    this.mistralApiKey = process.env.MISTRAL_API_KEY;
  }

  /**
   * Parse Excel file and extract test cases
   * @param {string} filePath - Path to Excel file
   * @returns {Array} - Array of parsed test cases
   */
  async parseExcelFile(filePath) {
    try {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.readFile(filePath);

      // Get first worksheet (typically 'Test Cases')
      const worksheet = workbook.worksheets[0];
      if (!worksheet) {
        throw new Error('No worksheet found in Excel file');
      }

      const testCases = [];
      let rowCount = 0;

      // Skip header row (row 1)
      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return; // Skip header

        try {
          const values = row.values;
          if (!values || values.length < 2) return; // Skip empty rows

          // Map Excel columns to test case fields
          // Columns: A=ID, B=Title, C=ScenarioType, D=Preconditions, E=Steps, F=ExpectedResult, G=ConfidenceScore, H=ACMapping
          const testCase = {
            testCaseId: values[1],
            title: values[2],
            preconditions: values[3] || '',
            steps: this.parseSteps(values[4]),
            expectedResult: values[5] || '',
            acceptanceCriteriaMapping: this.parseACMapping(values[6]),
            confidenceScore: this.parseConfidenceScore(values[7]),
            scenarioType: this.parseScenarioType(values[8]),
            testLevel: this.parseTestLevel(values[8]),
            priority: values[7] || 'Medium',
            testCaseType: values[8] || ''
          };

          // Validate required fields
          if (!testCase.title) {
            logger.warn(`Row ${rowNumber}: Skipping - missing title`);
            return;
          }

          testCases.push(testCase);
          rowCount++;

        } catch (error) {
          logger.warn(`Row ${rowNumber}: Error parsing row -`, error.message);
        }
      });

      logger.info(`✅ Parsed ${rowCount} test cases from Excel file`);
      return testCases;

    } catch (error) {
      logger.error('Error parsing Excel file:', error);
      throw {
        code: 'EXCEL_PARSE_ERROR',
        message: 'Failed to parse Excel file',
        details: error.message,
        statusCode: 400
      };
    }
  }

  /**
   * Parse steps from Excel cell (multi-line format)
   * @param {string|Array} stepsData - Steps data from Excel
   * @returns {Array} - Normalized steps array
   */
  parseSteps(stepsData) {
    if (!stepsData) return [];

    let stepsText = '';
    if (typeof stepsData === 'string') {
      stepsText = stepsData;
    } else if (stepsData.richText && Array.isArray(stepsData.richText)) {
      stepsText = stepsData.richText.map(r => r.text).join('\n');
    }

    if (!stepsText) return [];

    // Split by newlines and parse numbered steps
    const lines = stepsText.split('\n').filter(l => l.trim());
    const steps = [];

    lines.forEach((line, index) => {
      // Try to extract step number and action
      const match = line.match(/^(\d+):\s*(.+)$/);
      if (match) {
        steps.push({
          number: parseInt(match[1]),
          action: match[2].trim(),
          expectedResult: ''
        });
      } else if (line.trim()) {
        steps.push({
          number: index + 1,
          action: line.trim(),
          expectedResult: ''
        });
      }
    });

    return steps;
  }

  /**
   * Parse confidence score from percentage string
   * @param {string|number} scoreData - Confidence score (e.g., "85%")
   * @returns {number} - Parsed score (0-100)
   */
  parseConfidenceScore(scoreData) {
    if (!scoreData) return 75;

    const scoreStr = String(scoreData).replace('%', '').trim();
    const score = parseInt(scoreStr, 10);

    if (!isNaN(score)) {
      if (score < 0) return 0;
      if (score > 100) return 100;
      return score;
    }

    const normalized = scoreStr.toLowerCase();
    if (normalized.includes('high')) return 90;
    if (normalized.includes('medium')) return 70;
    if (normalized.includes('low')) return 50;

    return 75;
  }

  /**
   * Parse scenario type from the imported Type field
   * @param {string} typeData - Type field from Excel.
   * @returns {string} - One of POSITIVE, NEGATIVE, EDGE
   */
  parseScenarioType(typeData) {
    if (!typeData) return 'POSITIVE';

    const normalized = String(typeData).trim().toLowerCase();
    if (normalized.includes('negative')) return 'NEGATIVE';
    if (normalized.includes('edge') || normalized.includes('boundary')) return 'EDGE';
    return 'POSITIVE';
  }

  /**
   * Parse test level from the imported Type field
   * @param {string} typeData - Type field from Excel.
   * @returns {string|undefined} - Valid test level or undefined
   */
  parseTestLevel(typeData) {
    if (!typeData) return undefined;

    const normalized = String(typeData).trim().toLowerCase();
    if (normalized.includes('unit')) return 'unit';
    if (normalized.includes('integration')) return 'integration';
    if (normalized.includes('e2e')) return 'e2e';
    if (normalized.includes('api')) return 'api';
    if (normalized.includes('ui')) return 'ui';
    return undefined;
  }

  /**
   * Parse AC Mapping from comma-separated list
   * @param {string} acData - AC data (e.g., "AC1, AC2, AC3")
   * @returns {Array} - Array of AC indices [0, 1, 2]
   */
  parseACMapping(acData) {
    if (!acData) return [];

    const acStr = String(acData).trim();
    const matches = acStr.match(/AC(\d+)/gi) || [];

    return matches
      .map(match => parseInt(match.replace('AC', '')) - 1) // Convert AC1 -> 0
      .filter(num => !isNaN(num) && num >= 0);
  }

  /**
   * Infer domain from test case content
   * @param {Object} testCase - Test case data
   * @returns {string} - Inferred domain
   */
  inferDomain(testCase) {
    const content = `${testCase.title} ${testCase.preconditions} ${JSON.stringify(testCase.steps)}`.toLowerCase();

    const domainKeywords = {
      'e-commerce': ['shopping', 'cart', 'product', 'order', 'payment', 'checkout', 'store'],
      'banking': ['account', 'transaction', 'balance', 'transfer', 'loan', 'credit', 'debit'],
      'healthcare': ['patient', 'medical', 'health', 'appointment', 'prescription', 'diagnosis'],
      'social-media': ['post', 'comment', 'like', 'follow', 'feed', 'profile', 'message'],
      'education': ['course', 'student', 'grade', 'assignment', 'lesson', 'exam'],
      'travel': ['booking', 'reservation', 'flight', 'hotel', 'trip', 'destination'],
      'testing': ['test', 'automation', 'selenium', 'api', 'ui', 'functional', 'regression'],
    };

    for (const [domain, keywords] of Object.entries(domainKeywords)) {
      if (keywords.some(keyword => content.includes(keyword))) {
        return domain;
      }
    }

    return 'general';
  }

  /**
   * Build searchable content string from test case
   * @param {Object} testCase - Test case data
   * @returns {string} - Concatenated searchable text
   */
  buildContentString(testCase) {
    const parts = [
      testCase.title,
      testCase.preconditions,
      testCase.expectedResult,
    ];

    if (testCase.steps && Array.isArray(testCase.steps)) {
      const stepTexts = testCase.steps.map(step =>
        typeof step === 'string' ? step : (step.action || '')
      );
      parts.push(...stepTexts);
    }

    return parts.filter(Boolean).join(' ');
  }

  /**
   * Generate embeddings for text content using Mistral
   * @param {string} text - Text to embed
   * @returns {Array<number>} - Embedding vector
   */
  async generateEmbeddings(text) {
    if (!this.mistralApiKey) {
      logger.warn('Mistral API key not available, using zero embeddings');
      return new Array(1024).fill(0);
    }

    try {
      const response = await axios.post('https://api.mistral.ai/v1/embeddings', {
        model: 'mistral-embed',
        input: text
      }, {
        headers: {
          'Authorization': `Bearer ${this.mistralApiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      });

      return response.data.data[0].embedding;

    } catch (error) {
      logger.error('Error generating embeddings:', error.response?.data || error.message);
      return new Array(1024).fill(0);
    }
  }

  /**
   * Import test cases from Excel file to MongoDB
   * @param {string} filePath - Path to Excel file
   * @param {Object} options - Import options
   * @returns {Object} - Import results
   */
  async importFromExcel(filePath, options = {}) {
    const {
      storyId = null,
      userId = null,
      batchSize = 5,
      forceUpdate = false,
      importSource = 'excel_import'
    } = options;

    try {
      logger.info(`🔄 Starting Excel import from: ${filePath}`);

      // Parse Excel file
      const testCases = await this.parseExcelFile(filePath);

      if (testCases.length === 0) {
        return {
          success: true,
          imported: 0,
          skipped: 0,
          failed: 0,
          message: 'No test cases found in Excel file',
          details: []
        };
      }

      logger.info(`📊 Found ${testCases.length} test cases to import`);

      let imported = 0;
      let skipped = 0;
      let failed = 0;
      const details = [];
      const startTime = Date.now();

      // Process in batches
      for (let i = 0; i < testCases.length; i += batchSize) {
        const batch = testCases.slice(i, i + batchSize);
        logger.debug(`Processing batch ${Math.ceil((i + 1) / batchSize)}/${Math.ceil(testCases.length / batchSize)}`);

        const batchPromises = batch.map(async (testCase) => {
          try {
            // Generate unique ID
            const caseId = uuidv4();
            const documentId = `tc_${caseId}`;

            // Check if already exists (using test case title as identifier)
            let existing = null;
            if (!forceUpdate) {
              existing = await KnowledgeDocument.findOne({
                title: testCase.title,
                sourceType: importSource
              });
            }

            if (existing && !forceUpdate) {
              logger.debug(`Skipping existing test case: ${testCase.title}`);
              return { status: 'skipped', reason: 'already_exists' };
            }

            // Infer domain
            const domain = this.inferDomain(testCase);

            // Build searchable content
            const content = this.buildContentString(testCase);

            // Generate embeddings
            const embeddings = await this.generateEmbeddings(content);

            // Create knowledge document
            const knowledgeDoc = new KnowledgeDocument({
              documentId,
              type: 'test_case',
              domain,
              title: testCase.title,
              content,
              testCaseData: {
                storyId: storyId || null,
                testCaseId: testCase.testCaseId || caseId,
                preconditions: testCase.preconditions,
                steps: testCase.steps,
                testData: {},
                expectedResult: testCase.expectedResult,
                scenarioType: testCase.scenarioType,
                acceptanceCriteriaMapping: testCase.acceptanceCriteriaMapping,
                confidenceScore: testCase.confidenceScore,
              },
              sourceId: testCase.testCaseId || caseId,
              sourceType: importSource,
              qualityScore: testCase.confidenceScore,
              tags: [testCase.scenarioType, domain].filter(Boolean),
              createdBy: userId || 'excel_import',
              embeddings,
            });

            await knowledgeDoc.save();

            return {
              status: 'imported',
              documentId,
              title: testCase.title
            };

          } catch (error) {
            logger.error(`Error importing test case: ${testCase.title}`, error);
            return {
              status: 'failed',
              title: testCase.title,
              error: error.message
            };
          }
        });

        const batchResults = await Promise.all(batchPromises);

        batchResults.forEach(result => {
          if (result.status === 'imported') {
            imported++;
            details.push({ ...result, statusText: '✅ Imported' });
          } else if (result.status === 'skipped') {
            skipped++;
            details.push({ ...result, statusText: '⏭️  Skipped' });
          } else if (result.status === 'failed') {
            failed++;
            details.push({ ...result, statusText: '❌ Failed' });
          }
        });

        // Delay between batches to avoid overwhelming API
        if (i + batchSize < testCases.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);

      logger.info(`✅ Excel import completed:
        - Imported: ${imported}
        - Skipped: ${skipped}
        - Failed: ${failed}
        - Duration: ${duration}s`);

      return {
        success: imported > 0,
        imported,
        skipped,
        failed,
        total: testCases.length,
        duration: `${duration}s`,
        message: `Successfully imported ${imported} test cases from Excel`,
        details
      };

    } catch (error) {
      logger.error('Error during Excel import:', error);
      throw {
        code: 'IMPORT_ERROR',
        message: 'Failed to import Excel file',
        statusCode: 500,
        details: error.message
      };
    }
  }
}

module.exports = new ImportService();
