// backend/src/services/ragFeedbackService.js

/**
 * RAG Feedback & Analytics Service
 * Captures user feedback on RAG-enhanced test cases and tracks pipeline performance
 */

const db = require('../config/database');
const logger = require('../utils/logger');

class RAGFeedbackService {
  /**
   * Record user feedback on a generated test case
   */
  async recordTestCaseFeedback(userId, storyId, testCaseId, feedback) {
    try {
      const { isUseful, rating, notes, ragEnhanced, retrievedDocuments } = feedback;

      // Store feedback in PostgreSQL for analytics
      const query = `
        INSERT INTO rag_feedback (
          user_id, story_id, test_case_id, is_useful, rating, 
          notes, rag_enhanced, retrieved_documents, feedback_date
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
        RETURNING *
      `;

      const result = await db.query(query, [
        userId,
        storyId,
        testCaseId,
        isUseful,
        rating,
        notes || null,
        ragEnhanced,
        JSON.stringify(retrievedDocuments || [])
      ]);

      logger.info('RAG feedback recorded', {
        userId,
        testCaseId,
        rating,
        isUseful
      });

      return {
        success: true,
        feedbackId: result.rows[0].id
      };
    } catch (error) {
      logger.error('Error recording RAG feedback:', error);
      throw {
        code: 'FEEDBACK_RECORDING_ERROR',
        message: 'Failed to record feedback',
        statusCode: 500
      };
    }
  }

  /**
   * Get feedback analytics for a user story
   */
  async getStoryAnalytics(storyId) {
    try {
      const query = `
        SELECT 
          COUNT(*) as total_ratings,
          AVG(rating) as avg_rating,
          SUM(CASE WHEN is_useful = true THEN 1 ELSE 0 END) as useful_count,
          SUM(CASE WHEN rag_enhanced = true THEN 1 ELSE 0 END) as rag_enhanced_count,
          SUM(CASE WHEN rag_enhanced = true AND is_useful = true THEN 1 ELSE 0 END) as rag_useful_count
        FROM rag_feedback
        WHERE story_id = $1
      `;

      const result = await db.query(query, [storyId]);
      const stats = result.rows[0];

      return {
        storyId,
        totalRatings: parseInt(stats.total_ratings),
        averageRating: parseFloat(stats.avg_rating) || 0,
        usefulCount: parseInt(stats.useful_count),
        ragEnhancedCount: parseInt(stats.rag_enhanced_count),
        ragUsefulCount: parseInt(stats.rag_useful_count),
        ragEffectiveness: stats.rag_enhanced_count > 0 
          ? (parseInt(stats.rag_useful_count) / parseInt(stats.rag_enhanced_count) * 100).toFixed(2)
          : 0
      };
    } catch (error) {
      logger.error('Error getting story analytics:', error);
      throw {
        code: 'ANALYTICS_ERROR',
        message: 'Failed to retrieve analytics',
        statusCode: 500
      };
    }
  }

  /**
   * Get overall RAG performance metrics
   */
  async getRagPerformanceMetrics(days = 7) {
    try {
      const query = `
        SELECT 
          COUNT(*) as total_feedbacks,
          AVG(rating) as avg_rating,
          SUM(CASE WHEN is_useful = true THEN 1 ELSE 0 END) as useful_count,
          SUM(CASE WHEN rag_enhanced = true AND is_useful = true THEN 1 ELSE 0 END) as rag_useful_count,
          SUM(CASE WHEN rag_enhanced = true THEN 1 ELSE 0 END) as total_rag_enhanced,
          COUNT(DISTINCT user_id) as unique_users
        FROM rag_feedback
        WHERE feedback_date > NOW() - INTERVAL '${days} days'
      `;

      const result = await db.query(query);
      const metrics = result.rows[0];

      const totalRag = parseInt(metrics.total_rag_enhanced);
      const ragUseful = parseInt(metrics.rag_useful_count);

      return {
        period: `${days} days`,
        totalFeedbacks: parseInt(metrics.total_feedbacks),
        averageRating: parseFloat(metrics.avg_rating) || 0,
        overallUtility: `${(parseInt(metrics.useful_count) / parseInt(metrics.total_feedbacks) * 100).toFixed(2)}%`,
        ragEnhancedCount: totalRag,
        ragUsefulCount: ragUseful,
        ragEffectiveness: totalRag > 0 ? `${(ragUseful / totalRag * 100).toFixed(2)}%` : '0%',
        uniqueUsers: parseInt(metrics.unique_users)
      };
    } catch (error) {
      logger.error('Error getting RAG performance metrics:', error);
      throw {
        code: 'METRICS_ERROR',
        message: 'Failed to retrieve metrics',
        statusCode: 500
      };
    }
  }

  /**
   * Get feedback samples for improvement
   */
  async getImprovementOpportunities(limit = 10) {
    try {
      const query = `
        SELECT 
          id, user_id, test_case_id, rating, notes, 
          is_useful, rag_enhanced, feedback_date
        FROM rag_feedback
        WHERE is_useful = false OR rating < 3
        ORDER BY feedback_date DESC
        LIMIT $1
      `;

      const result = await db.query(query, [limit]);

      return {
        totalLowRating: result.rows.length,
        samples: result.rows.map(row => ({
          feedbackId: row.id,
          userId: row.user_id,
          testCaseId: row.test_case_id,
          rating: row.rating,
          notes: row.notes,
          wasUseful: row.is_useful,
          wasRagEnhanced: row.rag_enhanced,
          date: row.feedback_date
        }))
      };
    } catch (error) {
      logger.error('Error getting improvement opportunities:', error);
      throw {
        code: 'OPPORTUNITIES_ERROR',
        message: 'Failed to retrieve opportunities',
        statusCode: 500
      };
    }
  }

  /**
   * Track RAG query execution time and success rate
   */
  async recordQueryExecution(queryMetrics) {
    try {
      const {
        userId,
        queryText,
        searchMethod,
        executionTime,
        resultsCount,
        isSuccessful,
        domain,
        error
      } = queryMetrics;

      const query = `
        INSERT INTO rag_query_logs (
          user_id, query_text, search_method, execution_time, 
          results_count, is_successful, domain, error_message, query_date
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
        RETURNING id
      `;

      const result = await db.query(query, [
        userId,
        queryText,
        searchMethod,
        executionTime,
        resultsCount,
        isSuccessful,
        domain || null,
        error || null
      ]);

      logger.info('Query execution recorded', {
        userId,
        searchMethod,
        executionTime,
        isSuccessful
      });

      return result.rows[0];
    } catch (error) {
      logger.error('Error recording query execution:', error);
      // Non-fatal - log error but don't throw
    }
  }

  /**
   * Get query performance statistics
   */
  async getQueryPerformanceStats(days = 7) {
    try {
      const query = `
        SELECT 
          search_method,
          COUNT(*) as total_queries,
          AVG(execution_time) as avg_time,
          MIN(execution_time) as min_time,
          MAX(execution_time) as max_time,
          SUM(CASE WHEN is_successful = true THEN 1 ELSE 0 END) as successful,
          AVG(results_count) as avg_results
        FROM rag_query_logs
        WHERE query_date > NOW() - INTERVAL '${days} days'
        GROUP BY search_method
      `;

      const result = await db.query(query);

      return result.rows.map(row => ({
        searchMethod: row.search_method,
        totalQueries: parseInt(row.total_queries),
        averageTime: parseFloat(row.avg_time).toFixed(2),
        minTime: parseFloat(row.min_time).toFixed(2),
        maxTime: parseFloat(row.max_time).toFixed(2),
        successRate: `${((parseInt(row.successful) / parseInt(row.total_queries)) * 100).toFixed(2)}%`,
        averageResults: parseFloat(row.avg_results).toFixed(2)
      }));
    } catch (error) {
      logger.error('Error getting query performance stats:', error);
      throw {
        code: 'PERFORMANCE_STATS_ERROR',
        message: 'Failed to retrieve performance stats',
        statusCode: 500
      };
    }
  }
}

module.exports = new RAGFeedbackService();
