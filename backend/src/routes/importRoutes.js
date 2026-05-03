// src/routes/importRoutes.js
/**
 * Import Routes
 * Handles file import endpoints for test cases
 */

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const importController = require('../controllers/importController');
const authMiddleware = require('../middleware/authMiddleware');
const logger = require('../utils/logger');

const router = express.Router();

// Configure multer for file uploads
const uploadDir = path.join(__dirname, '../../tmp/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename
    const uniqueSuffix = `${Date.now()}_${Math.round(Math.random() * 1E9)}`;
    cb(null, `${uniqueSuffix}_${file.originalname}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
      'application/vnd.ms-excel', // .xls
      'text/plain' // Sometimes Excel files are detected as plain text
    ];

    const allowedExts = ['.xlsx', '.xls'];
    const ext = path.extname(file.originalname).toLowerCase();

    if (allowedExts.includes(ext) || allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files (.xlsx, .xls) are allowed'), false);
    }
  }
});

/**
 * @route   POST /api/import/excel
 * @desc    Import test cases from Excel file
 * @access  Private
 * @body    {File} file - Excel file (.xlsx or .xls)
 * @body    {string} [storyId] - Optional story ID to associate test cases
 * @body    {boolean} [forceUpdate] - Force update existing test cases
 * @returns {Object} Import result with statistics
 * 
 * @example
 * POST /api/import/excel
 * Content-Type: multipart/form-data
 * 
 * --boundary
 * Content-Disposition: form-data; name="file"; filename="test-cases.xlsx"
 * Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
 * 
 * [binary Excel file content]
 * --boundary
 * Content-Disposition: form-data; name="storyId"
 * 
 * story-123
 * --boundary
 * Content-Disposition: form-data; name="forceUpdate"
 * 
 * false
 * --boundary--
 */
router.post(
  '/excel',
  authMiddleware.authenticateToken,
  upload.single('file'),
  async (req, res, next) => {
    try {
      await importController.importExcel(req, res, next);
    } catch (error) {
      logger.error('Error in import/excel route:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to process import request',
        code: 'REQUEST_ERROR'
      });
    }
  }
);

/**
 * @route   POST /api/import/file
 * @desc    Import test cases from any supported file format
 * @access  Private
 * @body    {File} file - Import file (.xlsx, .xls, .json, etc.)
 * @body    {string} [storyId] - Optional story ID
 * @body    {boolean} [forceUpdate] - Force update existing
 * @returns {Object} Import result with statistics
 */
router.post(
  '/file',
  authMiddleware.authenticateToken,
  upload.single('file'),
  async (req, res, next) => {
    try {
      await importController.importFile(req, res, next);
    } catch (error) {
      logger.error('Error in import/file route:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to process file import',
        code: 'REQUEST_ERROR'
      });
    }
  }
);

/**
 * @route   GET /api/import/status
 * @desc    Get import service status and capabilities
 * @access  Private
 * @returns {Object} Import service status
 */
router.get(
  '/status',
  authMiddleware.authenticateToken,
  async (req, res, next) => {
    try {
      await importController.getImportStatus(req, res, next);
    } catch (error) {
      logger.error('Error in import/status route:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get import status',
        code: 'REQUEST_ERROR'
      });
    }
  }
);

// Error handler for multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'FILE_TOO_LARGE') {
      return res.status(413).json({
        success: false,
        error: 'File size exceeds 10MB limit',
        code: 'FILE_TOO_LARGE'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: 'Multiple files not allowed',
        code: 'MULTIPLE_FILES'
      });
    }
  }

  if (error && error.message === 'Only Excel files (.xlsx, .xls) are allowed') {
    return res.status(400).json({
      success: false,
      error: error.message,
      code: 'INVALID_FILE_TYPE'
    });
  }

  next(error);
});

module.exports = router;
