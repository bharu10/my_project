// src/testcase_generator/services/testcaseService.js
const { v4: uuidv4 } = require('uuid');
const db = require('../../config/database');
const logger = require('../../utils/logger');

class TestCaseService {
  /**
   * Create test cases in database
   */
  async createTestCases(storyId, testCases, confidenceScores) {
    try {
      logger.info(`💾 createTestCases: Starting insertion for storyId=${storyId}, count=${testCases.length}`);
      const createdCases = [];

      for (let i = 0; i < testCases.length; i++) {
        const tc = testCases[i];
        // Use UUID for testCaseId to ensure uniqueness across generations
        const testCaseId = uuidv4();
        const score = confidenceScores[i] || 75;
        const caseId = uuidv4();

        logger.debug(`💾 Inserting test case ${i + 1}/${testCases.length}:`, {
          testCaseId,
          title: tc.title.substring(0, 50),
          storyId
        });

        const result = await db.query(
          `INSERT INTO test_cases 
           (id, story_id, test_case_id, title, preconditions, steps, test_data, 
            expected_result, scenario_type, confidence_score, acceptance_criteria_mapping)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           RETURNING *`,
          [
            caseId,
            storyId,
            testCaseId,
            tc.title,
            tc.preconditions || '',
            JSON.stringify(tc.steps || []),
            JSON.stringify(tc.testData || {}),
            tc.expectedResult || '',
            tc.scenarioType || 'POSITIVE',
            score,
            JSON.stringify(tc.acceptanceCriteriaMapping || [])
          ]
        );

        // In mock mode, result.rows will be empty, so return a mock test case object
        if (result.rows.length === 0) {
          logger.debug(`💾 Mock mode: Creating mock object for test case ${testCaseId}`);
          createdCases.push({
            id: caseId,
            story_id: storyId,
            test_case_id: testCaseId,
            title: tc.title,
            preconditions: tc.preconditions || '',
            steps: tc.steps || [],
            test_data: tc.testData || {},
            expected_result: tc.expectedResult || '',
            scenario_type: tc.scenarioType || 'POSITIVE',
            confidence_score: score,
            acceptance_criteria_mapping: tc.acceptanceCriteriaMapping || [],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
        } else {
          logger.debug(`💾 Database mode: Received ${result.rows.length} rows back`);
          createdCases.push(result.rows[0]);
        }
      }

      logger.info(`✅ Created ${createdCases.length} test cases for story ${storyId}`, {
        storyId,
        expectedCount: testCases.length,
        actualCount: createdCases.length,
        countMatch: createdCases.length === testCases.length ? '✅' : '❌',
        titles: createdCases.slice(0, 3).map(tc => tc.title)
      });
      return createdCases;
    } catch (error) {
      logger.error('Test case creation error:', error);
      throw error;
    }
  }

  /**
   * Get test cases for a story
   */
  async getTestCases(storyId, limit = 20, offset = 0) {
    try {
      logger.info(`🔍 getTestCases: Fetching for storyId=${storyId}, limit=${limit}, offset=${offset}`);
      
      const result = await db.query(
        `SELECT * FROM test_cases WHERE story_id = $1 ORDER BY created_at LIMIT $2 OFFSET $3`,
        [storyId, limit, offset]
      );

      logger.info(`✅ getTestCases: Retrieved ${result.rows.length} rows from database`, {
        storyId,
        rowCount: result.rows.length,
        firstRowId: result.rows[0]?.id,
        firstRowStoryId: result.rows[0]?.story_id
      });

      // Parse JSON fields
      const rows = result.rows.map(tc => ({
        ...tc,
        steps: tc.steps ? JSON.parse(tc.steps) : [],
        test_data: tc.test_data ? JSON.parse(tc.test_data) : {},
        acceptance_criteria_mapping: tc.acceptance_criteria_mapping ? JSON.parse(tc.acceptance_criteria_mapping) : []
      }));

      logger.info(`✅ getTestCases: Parsed ${rows.length} test cases`, {
        storyId,
        parsedCount: rows.length,
        firstParsedTitles: rows.slice(0, 3).map(r => r.title)
      });

      // Return array for simplicity
      return rows;
    } catch (error) {
      logger.error('Get test cases error:', error);
      throw error;
    }
  }

  /**
   * Get single test case
   */
  async getTestCase(testCaseId) {
    try {
      const result = await db.query(
        'SELECT * FROM test_cases WHERE id = $1',
        [testCaseId]
      );

      if (result.rows.length === 0) {
        throw {
          code: 'NOT_FOUND',
          message: 'Test case not found',
          statusCode: 404
        };
      }

      const tc = result.rows[0];
      return {
        ...tc,
        steps: JSON.parse(tc.steps),
        test_data: JSON.parse(tc.test_data),
        acceptance_criteria_mapping: JSON.parse(tc.acceptance_criteria_mapping)
      };
    } catch (error) {
      logger.error('Get test case error:', error);
      throw error;
    }
  }

  /**
   * Update test case
   */
  async updateTestCase(testCaseId, updates) {
    try {
      const fields = [];
      const values = [];
      let paramIndex = 1;

      if (updates.title) {
        fields.push(`title = $${paramIndex++}`);
        values.push(updates.title);
      }
      if (updates.expectedResult) {
        fields.push(`expected_result = $${paramIndex++}`);
        values.push(updates.expectedResult);
      }
      if (updates.status) {
        fields.push(`status = $${paramIndex++}`);
        values.push(updates.status);
      }
      if (updates.actualResult) {
        fields.push(`actual_result = $${paramIndex++}`);
        values.push(updates.actualResult);
      }

      fields.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(testCaseId);

      const query = `UPDATE test_cases SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;

      const result = await db.query(query, values);

      if (result.rows.length === 0) {
        throw {
          code: 'NOT_FOUND',
          message: 'Test case not found',
          statusCode: 404
        };
      }

      logger.info(`Updated test case: ${testCaseId}`);
      return result.rows[0];
    } catch (error) {
      logger.error('Update test case error:', error);
      throw error;
    }
  }

  /**
   * Delete test case
   */
  async deleteTestCase(testCaseId) {
    try {
      const result = await db.query(
        'DELETE FROM test_cases WHERE id = $1 RETURNING id',
        [testCaseId]
      );

      if (result.rows.length === 0) {
        throw {
          code: 'NOT_FOUND',
          message: 'Test case not found',
          statusCode: 404
        };
      }

      logger.info(`Deleted test case: ${testCaseId}`);
      return result.rows[0];
    } catch (error) {
      logger.error('Delete test case error:', error);
      throw error;
    }
  }
}

module.exports = new TestCaseService();
