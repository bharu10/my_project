// src/services/exportService.js
const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

class ExportService {
  /**
   * Export test cases to Excel
   */
  async exportToExcel(testCases, story) {
    try {
      // Defensive: normalize inputs
      if (!Array.isArray(testCases) && testCases && Array.isArray(testCases.testCases)) {
        testCases = testCases.testCases;
      }
      testCases = Array.isArray(testCases) ? testCases : [];
      story = story || { id: null, title: '', description: '', acceptanceCriteria: [] };

      logger.info(`Preparing Excel export - ${testCases.length} test cases`);
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Test Cases');

      // Set columns
      worksheet.columns = [
        { header: 'Test Case ID', key: 'test_case_id', width: 15 },
        { header: 'Title', key: 'title', width: 30 },
        { header: 'Scenario Type', key: 'scenario_type', width: 12 },
        { header: 'Preconditions', key: 'preconditions', width: 25 },
        { header: 'Steps', key: 'steps', width: 40 },
        { header: 'Expected Result', key: 'expected_result', width: 30 },
        { header: 'Confidence Score', key: 'confidence_score', width: 15 },
        { header: 'AC Mapping', key: 'ac_mapping', width: 20 }
      ];

      // Style header
      worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' }
      };

      // Add data rows
      testCases.forEach(tc => {
        const steps = Array.isArray(tc.steps) 
          ? tc.steps.map(s => `${s.number || ''}: ${s.action || ''}`).join('\n')
          : '';

        worksheet.addRow({
          test_case_id: tc.test_case_id,
          title: tc.title,
          scenario_type: tc.scenario_type,
          preconditions: tc.preconditions,
          steps,
          expected_result: tc.expected_result,
          confidence_score: `${tc.confidence_score}%`,
          ac_mapping: Array.isArray(tc.acceptance_criteria_mapping) 
            ? tc.acceptance_criteria_mapping.map(i => `AC${i + 1}`).join(', ')
            : ''
        });
      });

      // Create file
      const timestamp = Date.now();
      const filename = `test-cases-${timestamp}.xlsx`;
      const filepath = path.join(__dirname, '../../exports', filename);

      // Ensure exports directory exists
      const exportsDir = path.dirname(filepath);
      if (!fs.existsSync(exportsDir)) {
        fs.mkdirSync(exportsDir, { recursive: true });
      }

      await workbook.xlsx.writeFile(filepath);
      logger.info(`Excel export created: ${filename}`);

      return { filename, filepath };
    } catch (error) {
      logger.error('Excel export error:', error);
      throw {
        code: 'EXPORT_ERROR',
        message: 'Failed to export to Excel',
        statusCode: 500
      };
    }
  }

  /**
   * Export test cases to JSON
   */
  async exportToJSON(testCases, story) {
    try {
      // Defensive: normalize inputs
      if (!Array.isArray(testCases) && testCases && Array.isArray(testCases.testCases)) {
        testCases = testCases.testCases;
      }
      testCases = Array.isArray(testCases) ? testCases : [];
      story = story || { id: null, title: '', description: '', acceptanceCriteria: [] };

      const exportData = {
        story: {
          id: story.id,
          title: story.title,
          description: story.description,
          acceptanceCriteria: story.acceptanceCriteria || []
        },
        testCases: testCases.map(tc => ({
          id: tc.id,
          testCaseId: tc.test_case_id,
          title: tc.title,
          preconditions: tc.preconditions,
          steps: tc.steps || [],
          testData: tc.test_data,
          expectedResult: tc.expected_result,
          scenarioType: tc.scenario_type,
          acceptanceCriteriaMapping: tc.acceptance_criteria_mapping || [],
          confidenceScore: tc.confidence_score,
          status: tc.status,
          createdAt: tc.created_at
        })),
        exportMetadata: {
          totalCases: testCases.length,
          exportedAt: new Date().toISOString(),
          version: '1.0'
        }
      };

      logger.info(`JSON export created with ${testCases.length} test cases`);
      return exportData;
    } catch (error) {
      logger.error('JSON export error:', error);
      throw {
        code: 'EXPORT_ERROR',
        message: 'Failed to export to JSON',
        statusCode: 500
      };
    }
  }

  /**
   * Export test cases to CSV
   */
  async exportToCSV(testCases, story) {
    try {
      // Defensive: normalize inputs
      if (!Array.isArray(testCases) && testCases && Array.isArray(testCases.testCases)) {
        testCases = testCases.testCases;
      }
      testCases = Array.isArray(testCases) ? testCases : [];
      story = story || { id: null, title: '', description: '', acceptanceCriteria: [] };

      const headers = [
        'Test Case ID',
        'Title',
        'Scenario Type',
        'Preconditions',
        'Steps',
        'Expected Result',
        'Confidence Score',
        'Status'
      ];

      const rows = testCases.map(tc => [
        tc.test_case_id,
        `"${tc.title}"`,
        tc.scenario_type,
        `"${tc.preconditions}"`,
        `"${Array.isArray(tc.steps) ? tc.steps.length + ' steps' : ''}"`,
        `"${tc.expected_result}"`,
        `${tc.confidence_score}%`,
        tc.status
      ]);

      const csv = [
        headers.join(','),
        ...rows.map(row => row.join(','))
      ].join('\n');

      logger.info(`CSV export created with ${testCases.length} rows`);
      return csv;
    } catch (error) {
      logger.error('CSV export error:', error);
      throw {
        code: 'EXPORT_ERROR',
        message: 'Failed to export to CSV',
        statusCode: 500
      };
    }
  }
}

module.exports = new ExportService();
