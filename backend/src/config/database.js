// src/config/database.js
const { Pool } = require('pg');
const logger = require('../utils/logger');

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  database: process.env.DB_NAME || 'testcase_generator',
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  connectTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
  max: 20
});

let isConnected = false;
// In-memory mock store for when PostgreSQL is unavailable
const mockStore = {
  users: [],
  user_stories: [],
  test_cases: [],
  test_scripts: [],  // Add support for test scripts
  automation_recordings: []  // Add support for automation recordings
};

pool.on('error', (err) => {
  if (err.code !== 'ECONNREFUSED') {
    logger.error('Unexpected error on idle client', err);
  }
  isConnected = false;
});

pool.on('connect', () => {
  isConnected = true;
  logger.info('Database connection established');
});

// Retry connection with exponential backoff
const connectWithRetry = async (retries = 3, delayMs = 1000) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      logger.info(`Attempting database connection (${attempt}/${retries})...`);
      const client = await pool.connect();
      client.release();
      isConnected = true;
      return true;
    } catch (error) {
      logger.warn(
        `Database connection attempt ${attempt} failed:`,
        error.message
      );
      
      if (attempt < retries) {
        const wait = delayMs * Math.pow(2, attempt - 1);
        logger.info(`Retrying in ${wait}ms...`);
        await new Promise(resolve => setTimeout(resolve, wait));
      }
    }
  }
  return false;
};

// Initialize database schema on startup
const initializeDatabase = async () => {
  try {
    // Try to connect with retries
    const connected = await connectWithRetry(3, 2000);
    
    if (!connected) {
      logger.warn(
        'PostgreSQL connection failed. Running in mock mode.\n' +
        'To use database features, set up PostgreSQL:\n' +
        '  Windows WSL: wsl --install && apt-get install postgresql\n' +
        '  Or: https://www.postgresql.org/download/windows/'
      );
      isConnected = false;
      return;
    }

    const client = await pool.connect();
    
    // Create tables if they don't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        organization_id UUID,
        role VARCHAR(50) DEFAULT 'QA_ANALYST',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS user_stories (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(512) NOT NULL,
        description TEXT NOT NULL,
        acceptance_criteria JSONB NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS test_cases (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        story_id UUID NOT NULL REFERENCES user_stories(id) ON DELETE CASCADE,
        test_case_id VARCHAR(50) UNIQUE NOT NULL,
        title VARCHAR(255) NOT NULL,
        preconditions TEXT,
        steps JSONB NOT NULL,
        test_data JSONB,
        expected_result TEXT NOT NULL,
        actual_result TEXT,
        status VARCHAR(50) DEFAULT 'PENDING',
        scenario_type VARCHAR(50) CHECK (scenario_type IN ('POSITIVE', 'NEGATIVE', 'EDGE')),
        confidence_score DECIMAL(5, 2),
        acceptance_criteria_mapping JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS test_scripts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        story_id UUID NOT NULL REFERENCES user_stories(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        script_text TEXT,
        language VARCHAR(50) NOT NULL,
        framework VARCHAR(50) NOT NULL,
        format VARCHAR(50) DEFAULT 'file',
        confidence DECIMAL(5, 2) DEFAULT 75,
        metadata JSONB,
        status VARCHAR(50) DEFAULT 'generated',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS validation_results (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        testcase_id UUID NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
        rule_id VARCHAR(100),
        passed BOOLEAN,
        message TEXT,
        severity VARCHAR(50),
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS export_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        story_id UUID NOT NULL REFERENCES user_stories(id) ON DELETE CASCADE,
        format VARCHAR(50),
        file_path TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status VARCHAR(50) DEFAULT 'SUCCESS'
      );

      CREATE TABLE IF NOT EXISTS automation_recordings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        story_id UUID REFERENCES user_stories(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        recording_data JSONB DEFAULT '{}',
        generated_code JSONB DEFAULT '{}',
        language VARCHAR(50) NOT NULL DEFAULT 'javascript',
        framework VARCHAR(50) DEFAULT 'playwright',
        mode VARCHAR(50) NOT NULL,
        status VARCHAR(50) DEFAULT 'generated',
        execution_result JSONB DEFAULT '{}',
        metadata JSONB DEFAULT '{}',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_story_id ON test_cases(story_id);
      CREATE INDEX IF NOT EXISTS idx_confidence_score ON test_cases(confidence_score);
      CREATE INDEX IF NOT EXISTS idx_scenario_type ON test_cases(scenario_type);
      CREATE INDEX IF NOT EXISTS idx_user_id ON user_stories(user_id);
      CREATE INDEX IF NOT EXISTS idx_automation_recordings_story_id ON automation_recordings(story_id);
      CREATE INDEX IF NOT EXISTS idx_automation_recordings_status ON automation_recordings(status);
      CREATE INDEX IF NOT EXISTS idx_automation_recordings_language ON automation_recordings(language);
      CREATE INDEX IF NOT EXISTS idx_test_scripts_story_id ON test_scripts(story_id);
    `);

    client.release();
    logger.info('Database initialized successfully');
  } catch (error) {
    logger.warn('Error initializing database:', error.message);
    logger.warn('Running in mock mode - database features will be limited');
    isConnected = false;
  }
};

module.exports = {
  pool,
  initializeDatabase,
  isConnected: () => isConnected,
  query: (text, params) => {
    if (!isConnected) {
      // Simple mock behavior for common queries used by the app
      const sql = (text || '').toLowerCase();

      // Handle INSERT INTO test_cases
      if (sql.startsWith('insert into test_cases')) {
        const [id, story_id, test_case_id, title, preconditions, stepsJson, testDataJson, expected_result, scenario_type, confidence_score, acMappingJson] = params;
        const now = new Date().toISOString();
        const row = {
          id,
          story_id,
          test_case_id,
          title,
          preconditions,
          steps: typeof stepsJson === 'string' ? stepsJson : JSON.stringify(stepsJson || []),
          test_data: typeof testDataJson === 'string' ? testDataJson : JSON.stringify(testDataJson || {}),
          expected_result,
          scenario_type,
          confidence_score,
          acceptance_criteria_mapping: typeof acMappingJson === 'string' ? acMappingJson : JSON.stringify(acMappingJson || []),
          created_at: now,
          updated_at: now
        };

        logger.debug(`[Mock DB] INSERT test_case:`, {
          id,
          story_id,
          test_case_id,
          title: title.substring(0, 50),
          storyIdType: typeof story_id
        });

        mockStore.test_cases.push(row);
        logger.info(`[Mock DB] Test case inserted. Total test cases in store: ${mockStore.test_cases.length}`);
        return Promise.resolve({ rows: [row], rowCount: 1 });
      }

      // Handle SELECT * FROM test_cases WHERE story_id = $1 ...
      if (sql.includes('select') && sql.includes('from test_cases') && sql.includes('where story_id')) {
        const storyId = params && params[0];
        const limit = params && params[1] ? parseInt(params[1], 10) : undefined;
        const offset = params && params[2] ? parseInt(params[2], 10) : 0;

        logger.debug(`[Mock DB] SELECT test_cases WHERE story_id: ${storyId}`, {
          totalInStore: mockStore.test_cases.length,
          storyIdType: typeof storyId,
          params,
          allStoredStoryIds: mockStore.test_cases.map(tc => tc.story_id)
        });

        // More robust story_id matching - handle both string and UUID comparisons
        const matches = mockStore.test_cases.filter(tc => {
          const storedId = tc.story_id;
          const queryId = storyId;

          // Exact match
          if (storedId === queryId) {
            return true;
          }

          // Handle case where one might be undefined/null
          if (!storedId || !queryId) {
            return false;
          }

          // String comparison (UUIDs should be strings)
          if (typeof storedId === 'string' && typeof queryId === 'string') {
            return storedId.toLowerCase() === queryId.toLowerCase();
          }

          return false;
        });

        logger.info(`[Mock DB] Found ${matches.length} test cases for story_id=${storyId}`, {
          matchedIds: matches.map(tc => tc.story_id),
          totalStored: mockStore.test_cases.length
        });

        const sliced = typeof limit === 'number' ? matches.slice(offset, offset + limit) : matches.slice(offset);

        if (sliced.length === 0 && matches.length > 0) {
          logger.warn(`[Mock DB] No test cases after slicing! Total matched=${matches.length}, limit=${limit}, offset=${offset}`);
        }

        logger.info(`[Mock DB] Returning ${sliced.length} test cases after slicing`);
        return Promise.resolve({ rows: sliced, rowCount: sliced.length });
      }

      // Handle INSERT INTO test_scripts - for test script generator
      if (sql.startsWith('insert into test_scripts')) {
        const [id, story_id, name, script_text, language, framework, format, confidence, metadataJson, status] = params;
        const now = new Date().toISOString();
        logger.debug('Inserting test script into mock store', { id, story_id, name, language, framework });
        const row = {
          id,
          story_id,
          name,
          script_text,
          language,
          framework,
          format,
          confidence,
          metadata: typeof metadataJson === 'string' ? JSON.parse(metadataJson) : (metadataJson || {}),
          status,
          created_at: now,
          updated_at: now
        };
        mockStore.test_scripts.push(row);
        logger.debug('Test script inserted, total scripts in store:', mockStore.test_scripts.length);
        return Promise.resolve({ rows: [row], rowCount: 1 });
      }

      // Handle SELECT * FROM test_scripts WHERE story_id = $1
      if (sql.includes('select') && sql.includes('from test_scripts') && sql.includes('where story_id')) {
        const storyId = params && params[0];
        logger.debug('Fetching test scripts by storyId from mock store', { storyId, totalScripts: mockStore.test_scripts.length });
        const limit = params && params[1] ? parseInt(params[1], 10) : 20;
        const offset = params && params[2] ? parseInt(params[2], 10) : 0;
        const matches = mockStore.test_scripts.filter(s => s.story_id === storyId);
        const sliced = matches.slice(offset, offset + limit);
        logger.debug('Filtered scripts', { matched: matches.length, returned: sliced.length });
        return Promise.resolve({ rows: sliced, rowCount: sliced.length });
      }

      // Handle SELECT * FROM test_scripts WHERE id = $1
      if (sql.includes('select') && sql.includes('from test_scripts') && sql.includes('where id')) {
        const scriptId = params && params[0];
        logger.debug('Fetching single test script from mock store', { scriptId, totalScripts: mockStore.test_scripts.length });
        const match = mockStore.test_scripts.find(s => s.id === scriptId);
        if (!match) {
          logger.warn('Script not found in mock store', { scriptId, availableIds: mockStore.test_scripts.map(s => s.id) });
        }
        return Promise.resolve({ rows: match ? [match] : [], rowCount: match ? 1 : 0 });
      }

      // Handle INSERT INTO automation_recordings
      if (sql.startsWith('insert into automation_recordings')) {
        const [id, story_id, name, recording_data, generated_code, language, framework, mode, status, metadata] = params;
        const now = new Date().toISOString();
        logger.debug('Inserting automation recording into mock store', { id, name, language, framework, mode });
        const row = {
          id,
          story_id,
          name,
          recording_data: typeof recording_data === 'string' ? JSON.parse(recording_data) : (recording_data || {}),
          generated_code: typeof generated_code === 'string' ? JSON.parse(generated_code) : (generated_code || {}),
          language,
          framework,
          mode,
          status,
          execution_result: {},
          metadata: typeof metadata === 'string' ? JSON.parse(metadata) : (metadata || {}),
          created_at: now,
          updated_at: now
        };
        mockStore.automation_recordings.push(row);
        logger.info('Automation recording saved to mock store', { id, recordingCount: mockStore.automation_recordings.length });
        return Promise.resolve({ rows: [row], rowCount: 1 });
      }

      // Handle SELECT * FROM automation_recordings WHERE story_id = $1
      if (sql.includes('select') && sql.includes('from automation_recordings') && sql.includes('where story_id')) {
        const storyId = params && params[0];
        logger.debug('Fetching automation recordings by storyId from mock store', { storyId, totalRecordings: mockStore.automation_recordings.length });
        const limit = params && params[1] ? parseInt(params[1], 10) : 20;
        const offset = params && params[2] ? parseInt(params[2], 10) : 0;
        const matches = mockStore.automation_recordings.filter(r => r.story_id === storyId);
        const sliced = matches.slice(offset, offset + limit);
        logger.debug('Filtered recordings', { matched: matches.length, returned: sliced.length });
        return Promise.resolve({ rows: sliced, rowCount: sliced.length });
      }

      // Handle SELECT * FROM automation_recordings WHERE id = $1
      if (sql.includes('select') && sql.includes('from automation_recordings') && sql.includes('where id')) {
        const recordingId = params && params[0];
        logger.debug('Fetching single automation recording from mock store', { recordingId, totalRecordings: mockStore.automation_recordings.length });
        const match = mockStore.automation_recordings.find(r => r.id === recordingId);
        if (!match) {
          logger.warn('Recording not found in mock store', { recordingId });
        }
        return Promise.resolve({ rows: match ? [match] : [], rowCount: match ? 1 : 0 });
      }

      // Handle UPDATE automation_recordings
      if (sql.startsWith('update automation_recordings')) {
        const recordingId = params && params[params.length - 1]; // Last param is usually the ID
        logger.debug('Updating automation recording in mock store', { recordingId });
        const index = mockStore.automation_recordings.findIndex(r => r.id === recordingId);
        if (index !== -1) {
          const now = new Date().toISOString();
          const updates = {};
          
          // Parse the UPDATE statement to extract field names
          if (sql.includes('name =')) updates.name = params[0];
          if (sql.includes('generated_code =')) updates.generated_code = params[0];
          if (sql.includes('recording_data =')) updates.recording_data = params[0];
          if (sql.includes('status =')) updates.status = params[0];
          if (sql.includes('execution_result =')) updates.execution_result = params[0];
          if (sql.includes('metadata =')) updates.metadata = params[0];
          
          const updated = {
            ...mockStore.automation_recordings[index],
            ...updates,
            updated_at: now
          };
          mockStore.automation_recordings[index] = updated;
          return Promise.resolve({ rows: [updated], rowCount: 1 });
        }
        return Promise.resolve({ rows: [], rowCount: 0 });
      }

      // Default mock: return empty result
      return Promise.resolve({ rows: [], rowCount: 0 });
    }
    return pool.query(text, params);
  },

  // Close the database pool gracefully. No-op in mock mode.
  close: async () => {
    try {
      if (isConnected && pool && typeof pool.end === 'function') {
        await pool.end();
        logger.info('Database pool closed');
      } else {
        logger.info('Database pool not connected; nothing to close');
      }
    } catch (err) {
      logger.warn('Error closing database pool:', err && err.message ? err.message : err);
    } finally {
      isConnected = false;
    }
  }
};

