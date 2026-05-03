// src/controllers/importController.js
const importService = require('../services/importService');
const logger = require('../utils/logger');
const path = require('path');
const fs = require('fs');

/**
 * Import Controller for handling file imports
 */
class ImportController {
  /**
   * Import test cases from Excel file
   * POST /api/import/excel
   * 
   * @param {Object} req - Express request
   * @param {File} req.file - Uploaded Excel file (via multer)
   * @param {Object} req.body - Request body
   * @param {string} req.body.storyId - Optional story ID to associate with test cases
   * @param {boolean} req.body.forceUpdate - Force update if test cases exist (default: false)
   */
  async importExcel(req, res, next) {
    let uploadedFilePath = null;

    try {
      const userId = req.user?.id || 'system';
      const { storyId, forceUpdate } = req.body;

      // Validate file upload
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: 'No file uploaded',
          code: 'NO_FILE'
        });
      }

      // Validate file type
      const fileExt = path.extname(req.file.originalname).toLowerCase();
      if (!['.xlsx', '.xls'].includes(fileExt)) {
        return res.status(400).json({
          success: false,
          error: 'Only Excel files (.xlsx, .xls) are supported',
          code: 'INVALID_FILE_TYPE'
        });
      }

      uploadedFilePath = req.file.path;

      logger.info('📥 Excel import request received', {
        filename: req.file.originalname,
        size: req.file.size,
        userId,
        storyId: storyId || 'none',
        forceUpdate: forceUpdate || false
      });

      // Perform import
      const result = await importService.importFromExcel(uploadedFilePath, {
        storyId: storyId || null,
        userId,
        forceUpdate: forceUpdate === 'true' || forceUpdate === true,
        importSource: 'excel_upload'
      });

      // Send success response
      return res.status(200).json({
        success: result.success,
        message: result.message,
        data: {
          imported: result.imported,
          skipped: result.skipped,
          failed: result.failed,
          total: result.total,
          duration: result.duration,
          details: result.details.slice(0, 100) // Limit details for response size
        }
      });

    } catch (error) {
      logger.error('❌ Excel import error:', error);

      const statusCode = error.statusCode || 500;
      const errorCode = error.code || 'IMPORT_ERROR';
      const message = error.message || 'Failed to import Excel file';

      return res.status(statusCode).json({
        success: false,
        error: message,
        code: errorCode,
        details: error.details || error.message
      });

    } finally {
      // Clean up uploaded file
      if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
        try {
          fs.unlinkSync(uploadedFilePath);
          logger.debug('Cleaned up temporary upload file');
        } catch (cleanupError) {
          logger.warn('Failed to clean up temporary file:', cleanupError.message);
        }
      }
    }
  }

  /**
   * Import test cases from uploaded file (handles multiple formats)
   * POST /api/import/file
   * 
   * @param {Object} req - Express request
   * @param {File} req.file - Uploaded file (via multer)
   */
  async importFile(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: 'No file uploaded',
          code: 'NO_FILE'
        });
      }

      const fileExt = path.extname(req.file.originalname).toLowerCase();

      // Route to appropriate handler
      if (['.xlsx', '.xls'].includes(fileExt)) {
        // Excel import
        return this.importExcel(req, res, next);
      } else if (fileExt === '.json') {
        // JSON import would go here
        return res.status(400).json({
          success: false,
          error: 'JSON import not yet implemented',
          code: 'NOT_IMPLEMENTED'
        });
      } else {
        return res.status(400).json({
          success: false,
          error: 'Unsupported file format. Supported: .xlsx, .xls',
          code: 'UNSUPPORTED_FORMAT'
        });
      }

    } catch (error) {
      logger.error('File import error:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to import file',
        code: 'IMPORT_ERROR'
      });
    }
  }

  /**
   * Get import status/history
   * GET /api/import/status
   */
  async getImportStatus(req, res, next) {
    try {
      // This would query import history from database if implemented
      // For now, return a simple status

      res.status(200).json({
        success: true,
        message: 'Import service is ready',
        capabilities: {
          formats: ['xlsx', 'xls'],
          maxFileSize: '10MB',
          supportedFields: [
            'testCaseId',
            'title',
            'scenarioType',
            'preconditions',
            'steps',
            'expectedResult',
            'confidenceScore',
            'acceptanceCriteriaMapping'
          ]
        }
      });

    } catch (error) {
      logger.error('Error getting import status:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get import status',
        code: 'STATUS_ERROR'
      });
    }
  }
}

module.exports = new ImportController();
