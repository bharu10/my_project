// src/routes/exportRoutes.js
const express = require('express');
const exportController = require('../controllers/exportController');
const authMiddleware = require('../middleware/authMiddleware');
const validationMiddleware = require('../middleware/validationMiddleware');
const schemas = require('../validators/schemas');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware.authenticateToken);

/**
 * @route   POST /api/export/excel
 * @desc    Export test cases to Excel
 * @access  Private
 */
router.post(
  '/excel',
  validationMiddleware.validate(schemas.exportSchema, 'body'),
  exportController.exportToExcel
);

/**
 * @route   POST /api/export/json
 * @desc    Export test cases to JSON
 * @access  Private
 */
router.post(
  '/json',
  validationMiddleware.validate(schemas.exportSchema, 'body'),
  exportController.exportToJSON
);

/**
 * @route   POST /api/export/csv
 * @desc    Export test cases to CSV
 * @access  Private
 */
router.post(
  '/csv',
  validationMiddleware.validate(schemas.exportSchema, 'body'),
  exportController.exportToCSV
);

/**
 * @route   GET /api/export/history
 * @desc    Get export history
 * @access  Private
 */
router.get(
  '/history',
  exportController.getExportHistory
);

module.exports = router;
