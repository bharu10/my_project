const express = require('express');
const { ragService, ingestionService } = require('../rag_pipeline');
const authMiddleware = require('../middleware/authMiddleware');
const logger = require('../utils/logger');

const router = express.Router();

// Apply authentication to all RAG routes
router.use(authMiddleware.authenticateToken);

/**
 * @route POST /api/rag/search
 * @desc Search for test cases in MongoDB knowledge base
 * @access Private (requires authentication)
 */
router.post('/search', async (req, res) => {
  try {
    const { query, searchMethod = 'hybrid', limit = 5, threshold = 0.5 } = req.body;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      });
    }

    logger.info('RAG search request', { 
      userId: req.user?.id, 
      query: query.substring(0, 100) + '...',
      searchMethod,
      limit 
    });

    // Use the mongoDbTestcaseService to search
    const mongoDbTestcaseService = require('../rag_pipeline/services/mongoDbTestcaseService');
    
    // Generate embeddings for the query if needed
    let embeddings = null;
    try {
      if (ragService.generateEmbeddings) {
        embeddings = await ragService.generateEmbeddings(query);
      }
    } catch (error) {
      logger.debug('Could not generate embeddings for search:', error.message);
    }

    // Search MongoDB
    const searchResults = await mongoDbTestcaseService.findRegressionTestcases(
      query,
      embeddings,
      {
        searchMethod,
        maxResults: limit,
        minRelevanceScore: threshold,
        includeMetadata: true
      }
    );

    // Format results
    const formattedResults = mongoDbTestcaseService.formatTestcasesForDisplay(searchResults);

    res.json({
      success: true,
      results: formattedResults,
      metadata: {
        query,
        searchMethod,
        totalResults: formattedResults.length,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('RAG search error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search knowledge base',
      details: error.message
    });
  }
});

/**
 * @route POST /api/rag/query
 * @desc Execute RAG query for user story
 * @access Private (requires authentication)
 */
router.post('/query', async (req, res) => {
  try {
    const { userStory, options = {} } = req.body;

    if (!userStory || !userStory.title) {
      return res.status(400).json({
        success: false,
        error: 'User story with title is required'
      });
    }

    logger.info('RAG query request', { userId: req.user?.id, title: userStory.title });

    const result = await ragService.executePipeline(userStory, options);

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    logger.error('RAG query error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to execute RAG query',
      details: error.message
    });
  }
});

/**
 * @route POST /api/rag/regression-testcases
 * @desc Retrieve regression testcases from MongoDB for a user story
 * @access Private (requires authentication)
 */
router.post('/regression-testcases', async (req, res) => {
  try {
    const { title, description, acceptanceCriteria, searchMethod = 'hybrid', count = 5 } = req.body;
    const mongoDbTestcaseService = require('../rag_pipeline/services/mongoDbTestcaseService');

    if (!title) {
      return res.status(400).json({
        success: false,
        error: 'User story title is required'
      });
    }

    // Validate count parameter
    const count_val = Math.min(Math.max(parseInt(count) || 5, 1), 50); // Clamp between 1-50

    logger.info('Regression testcases request', { 
      userId: req.user?.id, 
      title,
      searchMethod,
      count: count_val 
    });

    // Combine text for search
    const userStoryText = title + ' ' + (description || '') + ' ' + (acceptanceCriteria?.join(' ') || '');

    // Generate embeddings if possible
    let embeddings = null;
    if (ragService.generateEmbeddings) {
      try {
        embeddings = await ragService.generateEmbeddings(userStoryText);
      } catch (error) {
        logger.debug('Could not generate embeddings:', error.message);
      }
    }

    // Retrieve from MongoDB
    const regressionTestcases = await mongoDbTestcaseService.findRegressionTestcases(
      userStoryText,
      embeddings,
      {
        searchMethod,
        maxResults: count_val,
        minRelevanceScore: 0.2,
        includeMetadata: true
      }
    );

    // Format results for frontend
    const formattedResults = mongoDbTestcaseService.formatTestcasesForDisplay(regressionTestcases);

    res.json({
      success: true,
      data: {
        total: formattedResults.length,
        testcases: formattedResults,
        searchMethod,
        metadata: {
          timestamp: new Date().toISOString(),
          userStory: { title, description }
        }
      }
    });

  } catch (error) {
    logger.error('Regression testcases retrieval error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve regression testcases',
      details: error.message
    });
  }
});

/**
 * @route POST /api/rag/ingest
 * @desc Ingest test cases from PostgreSQL to MongoDB
 * @access Private (admin only)
 */
router.post('/ingest', async (req, res) => {
  try {
    // TODO: Add admin role check
    // if (req.user.role !== 'admin') {
    //   return res.status(403).json({ success: false, error: 'Admin access required' });
    // }

    const { limit = 100, offset = 0, batchSize = 10 } = req.body;

    logger.info('RAG ingestion request', { limit, offset, batchSize, userId: req.user?.id });

    const result = await ingestionService.ingestTestCases({
      limit,
      offset,
      batchSize
    });

    res.json({
      success: true,
      data: result,
      message: `Ingestion completed: ${result.ingested} ingested, ${result.skipped} skipped, ${result.errors} errors`
    });

  } catch (error) {
    logger.error('RAG ingestion error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to ingest test cases',
      details: error.message
    });
  }
});

/**
 * @route POST /api/rag/ingest/new
 * @desc Ingest selected newly generated test cases into MongoDB
 * @access Private (requires authentication)
 */
router.post('/ingest/new', async (req, res) => {
  try {
    const { selectedTestCases, story, forceUpdate = false } = req.body;

    if (!Array.isArray(selectedTestCases) || selectedTestCases.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Please provide at least one selected test case to ingest.'
      });
    }

    if (!story || !story.id) {
      return res.status(400).json({
        success: false,
        error: 'Story context is required to ingest test cases.'
      });
    }

    logger.info('RAG new test cases ingestion request', {
      userId: req.user?.id,
      selectedCount: selectedTestCases.length,
      storyId: story.id
    });

    const result = await ingestionService.ingestNewTestCases(selectedTestCases, story, { forceUpdate });
    const success = result.errors === 0;

    if (!success) {
      logger.warn('Selected test cases ingestion completed with errors', {
        ingested: result.ingested,
        skipped: result.skipped,
        errors: result.errors,
        errorDetails: result.errorDetails
      });

      return res.status(500).json({
        success: false,
        data: result,
        message: `Selected test cases ingestion completed with errors: ${result.ingested} ingested, ${result.skipped} skipped, ${result.errors} errors.`,
      });
    }

    res.json({
      success: true,
      data: result,
      message: `Selected test cases ingestion completed: ${result.ingested} ingested, ${result.skipped} skipped, ${result.errors} errors.`
    });
  } catch (error) {
    logger.error('RAG new ingestion error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to ingest newly generated test cases',
      details: error.message
    });
  }
});

/**
 * @route GET /api/rag/health
 * @desc Get RAG pipeline health and statistics
 * @access Private
 */
router.get('/health', async (req, res) => {
  try {
    const health = await ragService.getHealthStats();

    res.json({
      success: true,
      data: health
    });

  } catch (error) {
    logger.error('RAG health check error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get RAG health status',
      details: error.message
    });
  }
});

/**
 * @route POST /api/rag/rebuild-indexes
 * @desc Rebuild search indexes
 * @access Private (admin only)
 */
router.post('/rebuild-indexes', async (req, res) => {
  try {
    // TODO: Add admin role check
    // if (req.user.role !== 'admin') {
    //   return res.status(403).json({ success: false, error: 'Admin access required' });
    // }

    logger.info('RAG rebuild indexes request', { userId: req.user?.id });

    const result = await ragService.rebuildIndexes();

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    logger.error('RAG rebuild indexes error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to rebuild indexes',
      details: error.message
    });
  }
});

// ============================================================================
// Ingestion Tracking and Monitoring Endpoints
// ============================================================================

/**
 * @route GET /api/rag/ingestion/status
 * @desc Get ingestion status summary
 * @access Private
 */
router.get('/ingestion/status', async (req, res) => {
  try {
    const trackingService = require('../rag_pipeline/services/ingestionTrackingService');
    const summary = await trackingService.getIngestionSummary();

    res.json({
      success: true,
      data: summary
    });

  } catch (error) {
    logger.error('Error getting ingestion status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get ingestion status',
      details: error.message
    });
  }
});

/**
 * @route GET /api/rag/ingestion/metrics
 * @desc Get ingestion metrics and statistics
 * @access Private
 */
router.get('/ingestion/metrics', async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const trackingService = require('../rag_pipeline/services/ingestionTrackingService');
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    const endDate = new Date();

    const stats = await trackingService.getIngestionStats(startDate, endDate);
    const health = await trackingService.getHealthMetrics();

    res.json({
      success: true,
      data: {
        stats,
        health,
        period: { startDate, endDate, days: parseInt(days) }
      }
    });

  } catch (error) {
    logger.error('Error getting ingestion metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get ingestion metrics',
      details: error.message
    });
  }
});

/**
 * @route GET /api/rag/ingestion/activity
 * @desc Get recent ingestion activity
 * @access Private
 */
router.get('/ingestion/activity', async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    const trackingService = require('../rag_pipeline/services/ingestionTrackingService');
    
    const activity = await trackingService.getRecentActivity(parseInt(limit));

    res.json({
      success: true,
      data: {
        activity,
        count: activity.length,
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    logger.error('Error getting ingestion activity:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get ingestion activity',
      details: error.message
    });
  }
});

/**
 * @route GET /api/rag/ingestion/health
 * @desc Get RAG ingestion health metrics
 * @access Private
 */
router.get('/ingestion/health', async (req, res) => {
  try {
    const trackingService = require('../rag_pipeline/services/ingestionTrackingService');
    const health = await trackingService.getHealthMetrics();

    res.json({
      success: true,
      data: health
    });

  } catch (error) {
    logger.error('Error getting ingestion health:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get ingestion health metrics',
      details: error.message
    });
  }
});

/**
 * @route GET /api/rag/ingestion/failed
 * @desc Get failed ingestions for retry
 * @access Private (admin only)
 */
router.get('/ingestion/failed', async (req, res) => {
  try {
    const { limit = 100 } = req.query;
    const trackingService = require('../rag_pipeline/services/ingestionTrackingService');
    
    const failedIngestions = await trackingService.getFailedIngestions(parseInt(limit));

    res.json({
      success: true,
      data: {
        failedIngestions,
        count: failedIngestions.length,
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    logger.error('Error getting failed ingestions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get failed ingestions',
      details: error.message
    });
  }
});

/**
 * @route POST /api/rag/ingestion/retry/:eventId
 * @desc Retry failed ingestion
 * @access Private (admin only)
 */
router.post('/ingestion/retry/:eventId', async (req, res) => {
  try {
    const { eventId } = req.params;
    const trackingService = require('../rag_pipeline/services/ingestionTrackingService');
    
    const result = await trackingService.retryFailedIngestion(eventId);

    res.json({
      success: true,
      data: result,
      message: 'Ingestion marked for retry'
    });

  } catch (error) {
    logger.error('Error retrying ingestion:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retry ingestion',
      details: error.message
    });
  }
});

/**
 * @route GET /api/rag/dashboard/ingestion
 * @desc Get comprehensive ingestion dashboard data
 * @access Private
 */
router.get('/dashboard/ingestion', async (req, res) => {
  try {
    const trackingService = require('../rag_pipeline/services/ingestionTrackingService');
    
    const summary = await trackingService.getIngestionSummary();
    const health = await trackingService.getHealthMetrics();
    const activity = await trackingService.getRecentActivity(20);
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);
    const endDate = new Date();
    const stats = await trackingService.getIngestionStats(startDate, endDate);

    res.json({
      success: true,
      data: {
        summary,
        health,
        recentActivity: activity,
        weeklyStats: stats
      }
    });

  } catch (error) {
    logger.error('Error getting dashboard ingestion data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get dashboard data',
      details: error.message
    });
  }
});

/**
 * @route GET /api/rag/stats
 * @desc Get ingestion and search statistics
 * @access Private
 */
router.get('/stats', async (req, res) => {
  try {
    const ingestionStats = await ingestionService.getIngestionStats();

    res.json({
      success: true,
      data: {
        ingestion: ingestionStats
      }
    });

  } catch (error) {
    logger.error('RAG stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get RAG statistics',
      details: error.message
    });
  }
});

/**
 * @route POST /api/rag/test
 * @desc Run pipeline test with sample data
 * @access Private (admin only)
 */
router.post('/test', async (req, res) => {
  try {
    // TODO: Add admin role check
    // if (req.user.role !== 'admin') {
    //   return res.status(403).json({ success: false, error: 'Admin access required' });
    // }

    logger.info('RAG pipeline test request', { userId: req.user?.id });

    const testResult = await ragService.runPipelineTest();

    res.json({
      success: true,
      data: testResult
    });

  } catch (error) {
    logger.error('RAG pipeline test error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to run pipeline test',
      details: error.message
    });
  }
});

/**
 * @route DELETE /api/rag/testcases/:testcaseId
 * @desc Delete a test case from RAG pipeline
 * @desc NOTE: Only allows deletion of regression test cases from MongoDB
 * @desc Newly generated test cases (stored in PostgreSQL) cannot be deleted via this endpoint
 * @access Private
 */
router.delete('/testcases/:testcaseId', async (req, res) => {
  try {
    const { testcaseId } = req.params;
    
    logger.info('Deleting RAG testcase', { testcaseId });

    // Import the KnowledgeDocument model (stores RAG testcases)
    const KnowledgeDocument = require('../rag_pipeline/models/knowledgeDocument');
    const mongoose = require('mongoose');
    
    // Check if this is a PostgreSQL ID (numeric string) - newly generated test cases
    const isPostgresId = /^\d+$/.test(testcaseId);
    
    if (isPostgresId) {
      logger.info('Delete attempt on newly generated test case', { testcaseId });
      return res.status(403).json({
        success: false,
        error: 'Cannot delete newly generated test cases',
        message: 'Newly generated test cases are stored in the query database and cannot be deleted. Only regression test cases from MongoDB can be managed.',
        testcaseId
      });
    }
    
    let result = null;
    
    // Try deleting by MongoDB _id if it's a valid ObjectId
    if (mongoose.Types.ObjectId.isValid(testcaseId)) {
      result = await KnowledgeDocument.findByIdAndDelete(testcaseId);
    }
    
    // If not found by _id, try searching by documentId field
    if (!result) {
      result = await KnowledgeDocument.findOneAndDelete({ documentId: testcaseId });
    }
    
    if (!result) {
      return res.status(404).json({
        success: false,
        error: 'Test case not found in knowledge base',
        message: 'This test case was not found as a regression test case in MongoDB',
        testcaseId
      });
    }

    logger.info('RAG testcase deleted successfully', { testcaseId, title: result.title });

    res.json({
      success: true,
      message: 'Test case deleted successfully',
      data: { deletedId: testcaseId, title: result.title }
    });

  } catch (error) {
    logger.error('Delete testcase error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete test case',
      details: error.message
    });
  }
});

module.exports = router;