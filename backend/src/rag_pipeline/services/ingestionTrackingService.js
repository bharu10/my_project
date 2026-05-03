/**
 * Ingestion Tracking Service
 * Logs and tracks RAG ingestion events to PostgreSQL for monitoring and analytics
 */

const pool = require('../../config/database');
const logger = require('../../utils/logger');
const { v4: uuidv4 } = require('uuid');

class IngestionTrackingService {
  /**
   * Log an ingestion event
   * @param {Object} eventData - Event data to log
   * @returns {Object} - Logged event
   */
  async logIngestionEvent(eventData) {
    try {
      const {
        testCaseId,
        storyId,
        testCaseTitle,
        status = 'pending',
        method = 'automatic',
        qualityScore,
        confidenceScore,
        domain,
        scenarioType,
        embeddingGenerated = false,
        embeddingDimensions,
        embeddingProvider,
        embeddingError,
        errorMessage,
        errorStack,
        ingestionTimestamp,
        ingestionDurationMs
      } = eventData;

      const query = `
        INSERT INTO rag_ingestion_events (
          test_case_id, story_id, test_case_title, ingestion_status, ingestion_method,
          quality_score, confidence_score, domain, scenario_type,
          embedding_generated, embedding_dimensions, embedding_provider, embedding_error,
          error_message, error_stack, ingestion_timestamp, ingestion_duration_ms
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17
        ) RETURNING *
      `;

      const result = await pool.query(query, [
        testCaseId,
        storyId,
        testCaseTitle,
        status,
        method,
        qualityScore,
        confidenceScore,
        domain,
        scenarioType,
        embeddingGenerated,
        embeddingDimensions,
        embeddingProvider,
        embeddingError,
        errorMessage,
        errorStack,
        ingestionTimestamp,
        ingestionDurationMs
      ]);

      logger.debug(`Logged ingestion event for test case ${testCaseId}`);
      return result.rows[0];
    } catch (error) {
      logger.error('Error logging ingestion event:', error);
      throw error;
    }
  }

  /**
   * Create or update batch ingestion record
   * @param {Object} batchData - Batch data
   * @returns {Object} - Batch record
   */
  async createBatch(batchData) {
    try {
      const {
        batchName,
        batchNumber,
        sourceType = 'generation',
        totalSubmitted = 0
      } = batchData;

      const query = `
        INSERT INTO rag_ingestion_batches (
          batch_name, batch_number, source_type, total_submitted, start_timestamp
        ) VALUES ($1, $2, $3, $4, NOW())
        RETURNING id, batch_name, start_timestamp
      `;

      const result = await pool.query(query, [
        batchName,
        batchNumber,
        sourceType,
        totalSubmitted
      ]);

      logger.info(`Created ingestion batch: ${batchName}`);
      return result.rows[0];
    } catch (error) {
      logger.error('Error creating batch:', error);
      throw error;
    }
  }

  /**
   * Update batch ingestion results
   * @param {string} batchId - Batch ID
   * @param {Object} results - Ingestion results
   * @returns {Object} - Updated batch record
   */
  async updateBatchResults(batchId, results) {
    try {
      const {
        totalIngested,
        totalSkipped,
        totalFailed,
        durationMs,
        avgEmbeddingTimeMs,
        errorSummary
      } = results;

      const totalSubmitted = totalIngested + totalSkipped + totalFailed;
      const successRate = totalSubmitted > 0 
        ? ((totalIngested / totalSubmitted) * 100).toFixed(2) 
        : 0;

      const query = `
        UPDATE rag_ingestion_batches
        SET
          total_ingested = $1,
          total_skipped = $2,
          total_failed = $3,
          end_timestamp = NOW(),
          total_duration_ms = $4,
          avg_embedding_time_ms = $5,
          success_rate = $6,
          error_summary = $7,
          updated_at = NOW()
        WHERE id = $8
        RETURNING *
      `;

      const result = await pool.query(query, [
        totalIngested,
        totalSkipped,
        totalFailed,
        durationMs,
        avgEmbeddingTimeMs,
        successRate,
        errorSummary ? JSON.stringify(errorSummary) : null,
        batchId
      ]);

      logger.info(`Updated batch ${batchId} with results: ${totalIngested}/${totalSubmitted} ingested`);
      return result.rows[0];
    } catch (error) {
      logger.error('Error updating batch results:', error);
      throw error;
    }
  }

  /**
   * Log MongoDB sync status
   * @param {Object} syncData - Sync status data
   * @returns {Object} - Sync record
   */
  async logMongoDbSync(syncData) {
    try {
      const {
        testCaseId,
        mongodbDocumentId,
        syncStatus = 'synced',
        vectorIndexed = false,
        bm25Indexed = false,
        syncError = null
      } = syncData;

      const query = `
        INSERT INTO rag_mongodb_sync_status (
          test_case_id, mongodb_document_id, sync_status, 
          last_sync_timestamp, vector_indexed, bm25_indexed, sync_error_message
        ) VALUES ($1, $2, $3, NOW(), $4, $5, $6)
        ON CONFLICT (test_case_id) DO UPDATE SET
          mongodb_document_id = $2,
          sync_status = $3,
          last_sync_timestamp = NOW(),
          vector_indexed = $4,
          bm25_indexed = $5,
          sync_error_message = $6
        RETURNING *
      `;

      const result = await pool.query(query, [
        testCaseId,
        mongodbDocumentId,
        syncStatus,
        vectorIndexed,
        bm25Indexed,
        syncError
      ]);

      logger.debug(`Logged MongoDB sync for test case ${testCaseId}`);
      return result.rows[0];
    } catch (error) {
      logger.error('Error logging MongoDB sync:', error);
      throw error;
    }
  }

  /**
   * Get ingestion status summary
   * @returns {Object} - Summary statistics
   */
  async getIngestionSummary() {
    try {
      const query = `
        SELECT * FROM rag_ingestion_status_summary
      `;

      const result = await pool.query(query);
      if (result.rows.length === 0) {
        return {
          totalTestCases: 0,
          ingestedCount: 0,
          failedCount: 0,
          pendingCount: 0,
          skippedCount: 0,
          ingestionSuccessRate: 0,
          avgEmbeddingDimensions: 0,
          totalStories: 0
        };
      }

      const summary = result.rows[0];
      return {
        totalTestCases: summary.total_test_cases,
        ingestedCount: summary.ingested_count,
        failedCount: summary.failed_count,
        pendingCount: summary.pending_count,
        skippedCount: summary.skipped_count,
        ingestionSuccessRate: summary.ingestion_success_rate,
        avgEmbeddingDimensions: summary.avg_embedding_dimensions,
        totalStories: summary.total_stories
      };
    } catch (error) {
      logger.error('Error getting ingestion summary:', error);
      throw error;
    }
  }

  /**
   * Get recent ingestion activity
   * @param {number} limit - Number of records to return
   * @returns {Array} - Recent ingestion events
   */
  async getRecentActivity(limit = 50) {
    try {
      const query = `
        SELECT * FROM rag_recent_ingestion_activity LIMIT $1
      `;

      const result = await pool.query(query, [limit]);
      return result.rows;
    } catch (error) {
      logger.error('Error getting recent activity:', error);
      throw error;
    }
  }

  /**
   * Get ingestion statistics for a date range
   * @param {Date} startDate - Start date
   * @param {Date} endDate - End date
   * @returns {Object} - Statistics
   */
  async getIngestionStats(startDate, endDate) {
    try {
      const query = `
        SELECT
          DATE(created_at) as date,
          COUNT(*) as total_events,
          SUM(CASE WHEN ingestion_status = 'ingested' THEN 1 ELSE 0 END) as ingested,
          SUM(CASE WHEN ingestion_status = 'failed' THEN 1 ELSE 0 END) as failed,
          SUM(CASE WHEN ingestion_status = 'pending' THEN 1 ELSE 0 END) as pending,
          AVG(quality_score) as avg_quality,
          AVG(confidence_score) as avg_confidence
        FROM rag_ingestion_events
        WHERE created_at BETWEEN $1 AND $2
        GROUP BY DATE(created_at)
        ORDER BY date DESC
      `;

      const result = await pool.query(query, [startDate, endDate]);
      return result.rows;
    } catch (error) {
      logger.error('Error getting ingestion stats:', error);
      throw error;
    }
  }

  /**
   * Get failed ingestions for retry
   * @param {number} limit - Max records to return
   * @returns {Array} - Failed ingestion events
   */
  async getFailedIngestions(limit = 100) {
    try {
      const query = `
        SELECT *
        FROM rag_ingestion_events
        WHERE ingestion_status = 'failed'
        AND retry_count < 3
        ORDER BY created_at DESC
        LIMIT $1
      `;

      const result = await pool.query(query, [limit]);
      return result.rows;
    } catch (error) {
      logger.error('Error getting failed ingestions:', error);
      throw error;
    }
  }

  /**
   * Retry failed ingestion
   * @param {string} eventId - Event ID
   * @returns {Object} - Updated event
   */
  async retryFailedIngestion(eventId) {
    try {
      const query = `
        UPDATE rag_ingestion_events
        SET
          ingestion_status = 'pending',
          retry_count = retry_count + 1,
          last_retry_timestamp = NOW(),
          error_message = NULL,
          updated_at = NOW()
        WHERE id = $1
        RETURNING *
      `;

      const result = await pool.query(query, [eventId]);
      logger.info(`Marked ingestion event ${eventId} for retry`);
      return result.rows[0];
    } catch (error) {
      logger.error('Error retrying ingestion:', error);
      throw error;
    }
  }

  /**
   * Get ingestion health metrics
   * @returns {Object} - Health metrics
   */
  async getHealthMetrics() {
    try {
      const lastHourQuery = `
        SELECT
          COUNT(*) as total,
          SUM(CASE WHEN ingestion_status = 'ingested' THEN 1 ELSE 0 END) as successful,
          SUM(CASE WHEN ingestion_status = 'failed' THEN 1 ELSE 0 END) as failed,
          AVG(ingestion_duration_ms) as avg_duration_ms
        FROM rag_ingestion_events
        WHERE created_at > NOW() - INTERVAL '1 hour'
      `;

      const result = await pool.query(lastHourQuery);
      const lastHour = result.rows[0];

      const lastDay = await pool.query(`
        SELECT COUNT(*) as total
        FROM rag_ingestion_events
        WHERE created_at > NOW() - INTERVAL '1 day'
        AND ingestion_status = 'ingested'
      `);

      return {
        lastHour: {
          total: lastHour.total || 0,
          successful: lastHour.successful || 0,
          failed: lastHour.failed || 0,
          avgDurationMs: lastHour.avg_duration_ms || 0,
          successRate: lastHour.total > 0 
            ? ((lastHour.successful / lastHour.total) * 100).toFixed(2)
            : 0
        },
        lastDay: {
          ingestedCount: lastDay.rows[0].total || 0
        }
      };
    } catch (error) {
      logger.error('Error getting health metrics:', error);
      throw error;
    }
  }
}

module.exports = new IngestionTrackingService();
