const express = require('express');
const router = express.Router();
const logger = require('../../utils/logger');
const testcaseEvaluator = require('../evaluators/testcaseEvaluator');
const evaluationService = require('../services/evaluationService');
const mongoose = require('mongoose');

/**
 * POST /api/deepeval/evaluate
 * Evaluate a single test case
 */
router.post('/evaluate', async (req, res) => {
  try {
    const testcase = req.body;
    
    if (!testcase.id && !testcase._id) {
      return res.status(400).json({ 
        success: false, 
        error: 'Test case ID is required' 
      });
    }

    // Initialize MongoDB connection if not already connected
    if (mongoose.connection.readyState !== 1) {
      try {
        const mongoUri = process.env.MONGODB_URI;
        const dbName = process.env.MONGODB_DB_NAME || 'db_testcases';
        
        const appendDatabaseToUri = (uri, database) => {
          if (uri.includes('?')) {
            const [base, query] = uri.split('?');
            const normalizedBase = base.endsWith('/') ? base.slice(0, -1) : base;
            return `${normalizedBase}/${database}?${query}`;
          }
          const normalizedUri = uri.endsWith('/') ? uri.slice(0, -1) : uri;
          return `${normalizedUri}/${database}`;
        };

        if (mongoUri) {
          let connectionUri = mongoUri;
          if (!mongoUri.includes(dbName)) {
            connectionUri = appendDatabaseToUri(mongoUri, dbName);
          }
          
          await mongoose.connect(connectionUri, {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
            retryWrites: true,
            w: 'majority',
          });
          logger.info('✅ MongoDB connected for DeepEval');
        }
      } catch (mongoErr) {
        logger.warn('⚠️ MongoDB connection failed, will skip persistence:', mongoErr.message);
      }
    }

    const result = await testcaseEvaluator.evaluateTestCase(testcase);
    
    res.json({ 
      success: true, 
      data: result,
      message: 'Evaluation completed successfully'
    });
  } catch (error) {
    logger.error('Evaluation API error:', error);
    res.status(400).json({ 
      success: false, 
      error: error.message 
    });
  }
});

/**
 * GET /api/deepeval/results/:testcaseId
 * Get evaluation results for a test case
 */
router.get('/results/:testcaseId', async (req, res) => {
  try {
    const { testcaseId } = req.params;
    const result = await evaluationService.getEvaluationResult(testcaseId);
    
    if (!result) {
      return res.status(404).json({ 
        success: false, 
        error: 'Evaluation result not found' 
      });
    }

    res.json({ 
      success: true, 
      data: result 
    });
  } catch (error) {
    logger.error('Get results API error:', error);
    res.status(400).json({ 
      success: false, 
      error: error.message 
    });
  }
});

/**
 * GET /api/deepeval/all-results
 * Get all evaluation results with pagination
 */
router.get('/all-results', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const skip = parseInt(req.query.skip) || 0;
    
    const { results, total } = await evaluationService.getAllResults(limit, skip);
    
    res.json({ 
      success: true, 
      data: results,
      total,
      limit,
      skip
    });
  } catch (error) {
    logger.error('Get all results API error:', error);
    res.status(400).json({ 
      success: false, 
      error: error.message 
    });
  }
});

/**
 * GET /api/deepeval/metrics-summary
 * Get metrics summary statistics
 */
router.get('/metrics-summary', async (req, res) => {
  try {
    const summary = await evaluationService.getMetricsSummary();
    
    res.json({ 
      success: true, 
      data: summary 
    });
  } catch (error) {
    logger.error('Metrics summary API error:', error);
    res.status(400).json({ 
      success: false, 
      error: error.message 
    });
  }
});

module.exports = router;
