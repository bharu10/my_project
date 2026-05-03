// backend/src/routes/ragManagementRoutes.js

/**
 * RAG Management Routes
 * Administrative endpoints for monitoring, maintenance, and troubleshooting
 */

const express = require('express');
const ragFeedbackService = require('../services/ragFeedbackService');
const ragCacheService = require('../services/ragCacheService');
const authMiddleware = require('../middleware/authMiddleware');
const logger = require('../utils/logger');

const router = express.Router();

// Apply authentication to all management routes
router.use(authMiddleware.authenticateToken);

// TODO: Add admin role verification middleware
// router.use((req, res, next) => {
//   if (req.user.role !== 'admin') {
//     return res.status(403).json({ success: false, error: 'Admin access required' });
//   }
//   next();
// });

/**
 * @route GET /api/rag/management/feedback/analytics/:storyId
 * @desc Get feedback analytics for a specific story
 * @access Private (admin only)
 */
router.get('/feedback/analytics/:storyId', async (req, res) => {
  try {
    const { storyId } = req.params;

    logger.info('Fetching story feedback analytics', { storyId, userId: req.user?.id });

    const analytics = await ragFeedbackService.getStoryAnalytics(storyId);

    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    logger.error('Story analytics error:', error);
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message || 'Failed to retrieve analytics',
      details: error.details
    });
  }
});

/**
 * @route GET /api/rag/management/feedback/performance
 * @desc Get overall RAG performance metrics
 * @access Private (admin only)
 */
router.get('/feedback/performance', async (req, res) => {
  try {
    const { days = 7 } = req.query;

    logger.info('Fetching RAG performance metrics', { days, userId: req.user?.id });

    const metrics = await ragFeedbackService.getRagPerformanceMetrics(parseInt(days));

    res.json({
      success: true,
      data: metrics
    });
  } catch (error) {
    logger.error('RAG performance metrics error:', error);
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message || 'Failed to retrieve metrics',
      details: error.details
    });
  }
});

/**
 * @route GET /api/rag/management/feedback/improvements
 * @desc Get feedback samples for improvement opportunities
 * @access Private (admin only)
 */
router.get('/feedback/improvements', async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    logger.info('Fetching improvement opportunities', { limit, userId: req.user?.id });

    const opportunities = await ragFeedbackService.getImprovementOpportunities(parseInt(limit));

    res.json({
      success: true,
      data: opportunities
    });
  } catch (error) {
    logger.error('Improvement opportunities error:', error);
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message || 'Failed to retrieve opportunities',
      details: error.details
    });
  }
});

/**
 * @route GET /api/rag/management/query-performance
 * @desc Get query performance statistics
 * @access Private (admin only)
 */
router.get('/query-performance', async (req, res) => {
  try {
    const { days = 7 } = req.query;

    logger.info('Fetching query performance stats', { days, userId: req.user?.id });

    const stats = await ragFeedbackService.getQueryPerformanceStats(parseInt(days));

    res.json({
      success: true,
      data: {
        period: `${days} days`,
        statistics: stats
      }
    });
  } catch (error) {
    logger.error('Query performance stats error:', error);
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message || 'Failed to retrieve statistics',
      details: error.details
    });
  }
});

/**
 * @route GET /api/rag/management/cache/status
 * @desc Get cache status and statistics
 * @access Private (admin only)
 */
router.get('/cache/status', async (req, res) => {
  try {
    logger.info('Fetching cache status', { userId: req.user?.id });

    const cacheStats = await ragCacheService.getCacheStats();

    res.json({
      success: true,
      data: cacheStats
    });
  } catch (error) {
    logger.error('Cache status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve cache status',
      details: error.message
    });
  }
});

/**
 * @route POST /api/rag/management/cache/invalidate
 * @desc Invalidate all RAG caches
 * @access Private (admin only)
 */
router.post('/cache/invalidate', async (req, res) => {
  try {
    logger.info('Invalidating RAG caches', { userId: req.user?.id });

    await ragCacheService.invalidateAll();

    res.json({
      success: true,
      message: 'All RAG caches have been invalidated'
    });
  } catch (error) {
    logger.error('Cache invalidation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to invalidate caches',
      details: error.message
    });
  }
});

/**
 * @route POST /api/rag/management/feedback/record
 * @desc Record user feedback on a test case
 * @access Private
 */
router.post('/feedback/record', async (req, res) => {
  try {
    const userId = req.user.id;
    const { storyId, testCaseId, isUseful, rating, notes, ragEnhanced, retrievedDocuments } = req.body;

    if (!testCaseId || !storyId) {
      return res.status(400).json({
        success: false,
        error: 'storyId and testCaseId are required'
      });
    }

    if (rating && (rating < 1 || rating > 5)) {
      return res.status(400).json({
        success: false,
        error: 'Rating must be between 1 and 5'
      });
    }

    logger.info('Recording feedback', {
      userId,
      testCaseId,
      rating
    });

    const result = await ragFeedbackService.recordTestCaseFeedback(
      userId,
      storyId,
      testCaseId,
      {
        isUseful,
        rating,
        notes,
        ragEnhanced,
        retrievedDocuments
      }
    );

    res.json({
      success: true,
      data: result,
      message: 'Feedback recorded successfully'
    });
  } catch (error) {
    logger.error('Feedback recording error:', error);
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message || 'Failed to record feedback',
      details: error.details
    });
  }
});

/**
 * @route GET /api/rag/management/dashboard
 * @desc Get comprehensive RAG management dashboard data
 * @access Private (admin only)
 */
router.get('/dashboard', async (req, res) => {
  try {
    logger.info('Fetching management dashboard', { userId: req.user?.id });

    const [performance, performance30d, cacheStats, queryStats] = await Promise.all([
      ragFeedbackService.getRagPerformanceMetrics(7),
      ragFeedbackService.getRagPerformanceMetrics(30),
      ragCacheService.getCacheStats(),
      ragFeedbackService.getQueryPerformanceStats(7)
    ]);

    res.json({
      success: true,
      data: {
        lastWeek: performance,
        lastMonth: performance30d,
        cache: cacheStats,
        queryPerformance: queryStats
      }
    });
  } catch (error) {
    logger.error('Dashboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve dashboard data',
      details: error.message
    });
  }
});

/**
 * @route GET /api/rag/management/health-detail
 * @desc Get detailed health information with all component statuses
 * @access Private (admin only)
 */
router.get('/health-detail', async (req, res) => {
  try {
    logger.info('Fetching detailed health info', { userId: req.user?.id });

    // This can be extended to check individual components
    const cacheStatus = await ragCacheService.getCacheStats();
    
    res.json({
      success: true,
      data: {
        timestamp: new Date().toISOString(),
        cache: cacheStatus,
        // Additional component checks can be added here
        systemStatus: 'operational'
      }
    });
  } catch (error) {
    logger.error('Health detail error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve health details',
      details: error.message
    });
  }
});

module.exports = router;
