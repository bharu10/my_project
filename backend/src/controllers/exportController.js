// src/controllers/exportController.js
const exportService = require('../services/exportService');
const testcaseService = require('../services/testcaseService');
const scriptService = require('../testscript_generator/services/scriptService');
const storyService = require('../services/storyService');
const logger = require('../utils/logger');
const fs = require('fs');
const path = require('path');

class ExportController {
  /**
   * Export test cases to Excel
   * POST /api/export/excel
   */
  async exportToExcel(req, res, next) {
    try {
      const { storyId } = req.body;
      const userId = req.user.id;

      logger.info('Excel export requested', { storyId });

      // Verify story ownership (pass ownerId so mock mode returns proper owner)
      const story = await storyService.getStory(storyId, userId);
      if (story.user_id && story.user_id !== userId) {
        throw {
          code: 'UNAUTHORIZED',
          message: 'Cannot export this story',
          statusCode: 403
        };
      }

      // Get test cases
      const testCasesResult = await testcaseService.getTestCases(storyId, 1000, 0);
      const testCases = Array.isArray(testCasesResult) ? testCasesResult : (testCasesResult.testCases || []);

      logger.info('Exporting test cases', {
        storyId,
        testCaseCount: testCases.length
      });

      // Generate Excel file
      const exportResult = await exportService.exportToExcel(testCases, story);

      // Read file for download
      const fileContent = fs.readFileSync(exportResult.filepath);

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${exportResult.filename}"`);

      return res.send(fileContent);
    } catch (error) {
      logger.error('Excel export error:', error);
      next(error);
    }
  }

  async exportToJSON(req, res, next) {
    try {
      const { storyId, scriptIds } = req.body;
      const userId = req.user.id;

      logger.info('Export request received', { storyId, scriptIds, hasScriptIds: scriptIds && scriptIds.length > 0 });

      // Determine if exporting scripts or test cases
      const hasScriptIds = scriptIds && Array.isArray(scriptIds) && scriptIds.length > 0;
      
      if (hasScriptIds) {
        // Export scripts
        logger.info('JSON export requested for scripts', { scriptCount: scriptIds.length });

        try {
          const scripts = await Promise.all(
            scriptIds.map(async (scriptId) => {
              logger.debug('Fetching script', { scriptId });
              const script = await scriptService.getScript(scriptId);
              if (!script) {
                throw { code: 'NOT_FOUND', message: `Script ${scriptId} not found`, statusCode: 404 };
              }
              return script;
            })
          );

          const exportData = {
            type: 'scripts',
            scripts: scripts.map(s => ({
              id: s.id,
              name: s.name,
              scriptText: s.scriptText || s.script_text,
              language: s.language,
              framework: s.framework,
              confidence: s.confidence,
              createdAt: s.created_at,
              status: s.status
            })),
            exportMetadata: {
              totalScripts: scripts.length,
              exportedAt: new Date().toISOString(),
              version: '1.0'
            }
          };

          logger.info(`JSON export created with ${scripts.length} scripts`);
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Content-Disposition', `attachment; filename="scripts-${Date.now()}.json"`);
          return res.send(JSON.stringify(exportData, null, 2));
        } catch (scriptError) {
          logger.error('Error fetching scripts for export:', scriptError);
          throw scriptError;
        }
      } else if (storyId) {
        // Export test cases (original behavior)
        logger.info('JSON export requested for test cases', { storyId });

        const story = await storyService.getStory(storyId);
        if (story.user_id && story.user_id !== userId) {
          throw {
            code: 'UNAUTHORIZED',
            message: 'Cannot export this story',
            statusCode: 403
          };
        }

        const testCasesResult = await testcaseService.getTestCases(storyId, 1000, 0);
        const testCases = Array.isArray(testCasesResult) ? testCasesResult : (testCasesResult.testCases || []);

        const exportData = await exportService.exportToJSON(testCases, story);

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="test-cases-${Date.now()}.json"`);
        return res.send(JSON.stringify(exportData, null, 2));
      } else {
        throw {
          code: 'BAD_REQUEST',
          message: 'scriptIds or storyId must be provided',
          statusCode: 400
        };
      }
    } catch (error) {
      logger.error('JSON export error:', error);
      next(error);
    }
  }

  /**
   * Export test cases or scripts to CSV
   * POST /api/export/csv
   */
  async exportToCSV(req, res, next) {
    try {
      const { storyId, scriptIds } = req.body;
      const userId = req.user.id;

      logger.info('CSV export request received', { storyId, scriptIds });

      // Determine if exporting scripts or test cases
      if (scriptIds && Array.isArray(scriptIds) && scriptIds.length > 0) {
        // Export scripts as CSV
        logger.info('CSV export requested for scripts', { scriptCount: scriptIds.length });

        try {
          const scripts = await Promise.all(
            scriptIds.map(async (scriptId) => {
              logger.debug('Fetching script for CSV', { scriptId });
              const script = await scriptService.getScript(scriptId);
              if (!script) {
                throw { code: 'NOT_FOUND', message: `Script ${scriptId} not found`, statusCode: 404 };
              }
              return script;
            })
          );

          // Build CSV content for scripts
          let csvContent = 'Script ID,Name,Language,Framework,Confidence,Status,Created At\n';
          scripts.forEach(s => {
            const escapedName = (s.name || '').replace(/"/g, '""');
            csvContent += `"${s.id}","${escapedName}","${s.language}","${s.framework}","${s.confidence}%","${s.status || 'generated'}","${s.created_at}"\n`;
          });

          logger.info(`CSV export created with ${scripts.length} scripts`);
          res.setHeader('Content-Type', 'text/csv');
          res.setHeader('Content-Disposition', `attachment; filename="scripts-${Date.now()}.csv"`);
          return res.send(csvContent);
        } catch (scriptError) {
          logger.error('Error fetching scripts for CSV export:', scriptError);
          throw scriptError;
        }
      } else if (storyId) {
        // Export test cases (original behavior)
        logger.info('CSV export requested for test cases', { storyId });

        const story = await storyService.getStory(storyId);
        if (story.user_id && story.user_id !== userId) {
          throw {
            code: 'UNAUTHORIZED',
            message: 'Cannot export this story',
            statusCode: 403
          };
        }

        const testCasesResult = await testcaseService.getTestCases(storyId, 1000, 0);
        const testCases = Array.isArray(testCasesResult) ? testCasesResult : (testCasesResult.testCases || []);

        const csvContent = await exportService.exportToCSV(testCases, story);

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="test-cases-${Date.now()}.csv"`);
        return res.send(csvContent);
      } else {
        throw {
          code: 'BAD_REQUEST',
          message: 'Either storyId or scriptIds must be provided',
          statusCode: 400
        };
      }
    } catch (error) {
      logger.error('CSV export error:', error);
      next(error);
    }
  }

  /**
   * Get export history
   * GET /api/export/history
   */
  async getExportHistory(req, res, next) {
    try {
      const userId = req.user.id;
      const { limit = 10, offset = 0 } = req.query;

      logger.info('Fetching export history', { userId });

      // This would query export_logs table
      // For now, return placeholder
      return res.status(200).json({
        success: true,
        data: [],
        message: 'Export history feature coming soon'
      });
    } catch (error) {
      logger.error('Get export history error:', error);
      next(error);
    }
  }
}

module.exports = new ExportController();
