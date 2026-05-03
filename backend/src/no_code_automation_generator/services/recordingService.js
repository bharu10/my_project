// src/no_code_automation_generator/services/recordingService.js
const { v4: uuidv4 } = require('uuid');
const db = require('../../config/database');
const logger = require('../../utils/logger');

class RecordingService {
  /**
   * Create automation recordings
   */
  async createRecordings(storyId, recordings, confidenceScores = []) {
    try {
      const createdRecordings = [];

      for (let i = 0; i < recordings.length; i++) {
        const rec = recordings[i];
        const id = uuidv4();
        const score = confidenceScores[i] || 85;

        const result = await db.query(
          `INSERT INTO automation_recordings 
           (id, story_id, name, recording_data, generated_code, language, framework, mode, status, metadata)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           RETURNING *`,
          [
            id,
            storyId,
            rec.name || `automation-${i+1}`,
            JSON.stringify(rec.recordingData || {}),
            JSON.stringify(rec.generatedCode || {}),
            rec.language || 'javascript',
            rec.framework || 'playwright',
            rec.mode || 'recording', // 'recording', 'testcase', 'manual_steps'
            'generated',
            JSON.stringify({ confidence: score, ...rec.metadata })
          ]
        );

        if (result.rows.length === 0) {
          createdRecordings.push({
            id,
            story_id: storyId,
            name: rec.name || `automation-${i+1}`,
            recording_data: rec.recordingData || {},
            generated_code: rec.generatedCode || {},
            language: rec.language || 'javascript',
            framework: rec.framework || 'playwright',
            mode: rec.mode || 'recording',
            status: 'generated',
            metadata: { confidence: score, ...rec.metadata },
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
        } else {
          createdRecordings.push(this.normalizeRecording(result.rows[0]));
        }
      }

      logger.info(`Created ${createdRecordings.length} automation recordings for story ${storyId}`);
      return createdRecordings;
    } catch (error) {
      logger.error('Recording creation error:', error);
      throw error;
    }
  }

  /**
   * Get all recordings for a story
   */
  async getRecordings(storyId, limit = 20, offset = 0) {
    try {
      const result = await db.query(
        `SELECT * FROM automation_recordings WHERE story_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
        [storyId, limit, offset]
      );

      return result.rows.map(r => this.normalizeRecording(r));
    } catch (error) {
      logger.error('Get recordings error:', error);
      throw error;
    }
  }

  /**
   * Get single recording
   */
  async getRecording(recordingId) {
    try {
      const result = await db.query(
        'SELECT * FROM automation_recordings WHERE id = $1',
        [recordingId]
      );

      if (result.rows.length === 0) {
        throw {
          code: 'NOT_FOUND',
          message: 'Recording not found',
          statusCode: 404
        };
      }

      return this.normalizeRecording(result.rows[0]);
    } catch (error) {
      logger.error('Get recording error:', error);
      throw error;
    }
  }

  /**
   * Update recording
   */
  async updateRecording(recordingId, updates) {
    try {
      const fields = [];
      const values = [];
      let idx = 1;

      if (updates.name) { fields.push(`name = $${idx++}`); values.push(updates.name); }
      if (updates.generated_code) { fields.push(`generated_code = $${idx++}`); values.push(JSON.stringify(updates.generated_code)); }
      if (updates.recording_data) { fields.push(`recording_data = $${idx++}`); values.push(JSON.stringify(updates.recording_data)); }
      if (updates.status) { fields.push(`status = $${idx++}`); values.push(updates.status); }
      if (updates.execution_result) { fields.push(`execution_result = $${idx++}`); values.push(JSON.stringify(updates.execution_result)); }
      if (updates.metadata) { fields.push(`metadata = $${idx++}`); values.push(JSON.stringify(updates.metadata)); }

      fields.push('updated_at = CURRENT_TIMESTAMP');
      values.push(recordingId);

      const query = `UPDATE automation_recordings SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`;
      const result = await db.query(query, values);

      if (result.rows.length === 0) {
        throw {
          code: 'NOT_FOUND',
          message: 'Recording not found',
          statusCode: 404
        };
      }

      logger.info(`Updated automation recording: ${recordingId}`);
      return this.normalizeRecording(result.rows[0]);
    } catch (error) {
      logger.error('Update recording error:', error);
      throw error;
    }
  }

  /**
   * Delete recording
   */
  async deleteRecording(recordingId) {
    try {
      const result = await db.query(
        'DELETE FROM automation_recordings WHERE id = $1 RETURNING *',
        [recordingId]
      );

      if (result.rows.length === 0) {
        throw {
          code: 'NOT_FOUND',
          message: 'Recording not found',
          statusCode: 404
        };
      }

      logger.info(`Deleted automation recording: ${recordingId}`);
      return this.normalizeRecording(result.rows[0]);
    } catch (error) {
      logger.error('Delete recording error:', error);
      throw error;
    }
  }

  /**
   * Safely parse JSON strings, otherwise return raw value
   */
  safeJsonParse(value) {
    if (value === null || value === undefined) {
      return value;
    }

    if (typeof value !== 'string') {
      return value;
    }

    const trimmed = value.trim();
    if (
      (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
      (trimmed.startsWith('"') && trimmed.endsWith('"'))
    ) {
      try {
        return JSON.parse(value);
      } catch (err) {
        logger.warn('safeJsonParse failed, returning raw string', { error: err.message });
        return value;
      }
    }

    return value;
  }

  /**
   * Normalize recording from DB
   */
  normalizeRecording(row) {
    return {
      ...row,
      recording_data: this.safeJsonParse(row.recording_data) || {},
      generated_code: this.safeJsonParse(row.generated_code) || row.generated_code || '',
      execution_result: this.safeJsonParse(row.execution_result) || {},
      metadata: this.safeJsonParse(row.metadata) || {}
    };
  }
}

module.exports = new RecordingService();
