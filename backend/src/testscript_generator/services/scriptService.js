// src/testscript_generator/services/scriptService.js
const { v4: uuidv4 } = require('uuid');
const db = require('../../config/database');
const logger = require('../../utils/logger');

class ScriptService {
  /**
   * Normalize database snake_case fields to camelCase for API response
   */
  normalizeScript(r) {
    let metadata = {};
    if (r.metadata) {
      try {
        metadata = typeof r.metadata === 'string' ? JSON.parse(r.metadata) : r.metadata;
      } catch (e) {
        logger.warn('Failed to parse metadata for script', { scriptId: r.id, error: e.message });
        metadata = {};
      }
    }
    return {
      id: r.id,
      storyId: r.story_id,
      name: r.name,
      scriptText: r.script_text || '',
      language: r.language,
      framework: r.framework,
      format: r.format,
      confidence: r.confidence,
      metadata,
      status: r.status,
      created_at: r.created_at,
      updated_at: r.updated_at
    };
  }

  async createScripts(storyId, scripts, confidenceScores = []) {
    try {
      const created = [];
      for (let i = 0; i < scripts.length; i++) {
        const s = scripts[i];
        const id = uuidv4();
        const confidence = confidenceScores[i] || s.confidence || 75;

        const result = await db.query(
          `INSERT INTO test_scripts
           (id, story_id, name, script_text, language, framework, format, confidence, metadata, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
           RETURNING *`,
          [
            id,
            storyId,
            s.name || `script-${i+1}`,
            s.scriptText || s.script_text || '',
            s.language || 'javascript',
            s.framework || 'cypress',
            s.format || 'file',
            confidence,
            JSON.stringify(s.metadata || {}),
            s.status || 'generated'
          ]
        );

        if (result.rows.length === 0) {
          created.push({
            id,
            storyId,
            name: s.name || `script-${i+1}`,
            scriptText: s.scriptText || s.script_text || '',
            language: s.language || 'javascript',
            framework: s.framework || 'cypress',
            format: s.format || 'file',
            confidence,
            metadata: s.metadata || {},
            status: s.status || 'generated',
            created_at: new Date().toISOString()
          });
        } else {
          created.push(this.normalizeScript(result.rows[0]));
        }
      }

      logger.info(`Persisted ${created.length} scripts for story ${storyId}`);
      return created;
    } catch (error) {
      logger.error('Create scripts error:', error);
      throw error;
    }
  }

  async getScripts(storyId, limit = 20, offset = 0) {
    try {
      const result = await db.query(
        'SELECT * FROM test_scripts WHERE story_id = $1 ORDER BY created_at LIMIT $2 OFFSET $3',
        [storyId, limit, offset]
      );
      return result.rows.map(r => this.normalizeScript(r));
    } catch (error) {
      logger.error('Get scripts error:', error);
      throw error;
    }
  }

  async getScript(scriptId) {
    try {
      const result = await db.query('SELECT * FROM test_scripts WHERE id = $1', [scriptId]);
      if (result.rows.length === 0) throw { code: 'NOT_FOUND', message: 'Script not found', statusCode: 404 };
      return this.normalizeScript(result.rows[0]);
    } catch (error) {
      logger.error('Get script error:', error);
      throw error;
    }
  }

  async updateScript(scriptId, updates) {
    try {
      const fields = [];
      const values = [];
      let idx = 1;

      if (updates.name) { fields.push(`name = $${idx++}`); values.push(updates.name); }
      if (updates.script_text || updates.scriptText) { fields.push(`script_text = $${idx++}`); values.push(updates.script_text || updates.scriptText); }
      if (updates.status) { fields.push(`status = $${idx++}`); values.push(updates.status); }
      if (updates.metadata) { fields.push(`metadata = $${idx++}`); values.push(JSON.stringify(updates.metadata)); }

      fields.push('updated_at = CURRENT_TIMESTAMP');
      values.push(scriptId);

      const query = `UPDATE test_scripts SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`;
      const result = await db.query(query, values);
      if (result.rows.length === 0) throw { code: 'NOT_FOUND', message: 'Script not found', statusCode: 404 };
      return this.normalizeScript(result.rows[0]);
    } catch (error) {
      logger.error('Update script error:', error);
      throw error;
    }
  }

  async deleteScript(scriptId) {
    try {
      const result = await db.query('DELETE FROM test_scripts WHERE id = $1 RETURNING *', [scriptId]);
      if (result.rows.length === 0) throw { code: 'NOT_FOUND', message: 'Script not found', statusCode: 404 };
      return this.normalizeScript(result.rows[0]);
    } catch (error) {
      logger.error('Delete script error:', error);
      throw error;
    }
  }
}

module.exports = new ScriptService();
