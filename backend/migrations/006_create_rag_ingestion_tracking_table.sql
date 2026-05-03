-- RAG Ingestion Tracking and Status Management
-- Tracks which testcases have been ingested to the RAG knowledge base

-- ============================================================================
-- Ingestion Events and Status Log
-- ============================================================================

-- Table to track individual testcase ingestion events
CREATE TABLE IF NOT EXISTS rag_ingestion_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Test case identification
  test_case_id UUID NOT NULL,
  story_id UUID NOT NULL,
  test_case_title VARCHAR(500),
  
  -- Ingestion details
  ingestion_status VARCHAR(50) NOT NULL DEFAULT 'pending', -- pending, ingested, failed, skipped
  ingestion_timestamp TIMESTAMP,
  ingestion_duration_ms INTEGER,
  ingestion_method VARCHAR(50) NOT NULL DEFAULT 'automatic', -- automatic, manual, migration
  
  -- Embedding and processing
  embedding_generated BOOLEAN DEFAULT false,
  embedding_dimensions INTEGER,
  embedding_provider VARCHAR(50), -- 'mistral', 'openai', etc.
  embedding_error TEXT,
  
  -- Quality and metadata
  quality_score NUMERIC(5, 2),
  confidence_score NUMERIC(5, 2),
  domain VARCHAR(100),
  scenario_type VARCHAR(50),
  
  -- Error handling
  error_message TEXT,
  error_stack TEXT,
  retry_count INTEGER DEFAULT 0,
  last_retry_timestamp TIMESTAMP,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT fk_ingestion_test_case FOREIGN KEY (test_case_id) REFERENCES test_cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_ingestion_story FOREIGN KEY (story_id) REFERENCES user_stories(id) ON DELETE CASCADE
);

-- Indexes for efficient querying
CREATE INDEX idx_rag_ingestion_events_status ON rag_ingestion_events(ingestion_status);
CREATE INDEX idx_rag_ingestion_events_story ON rag_ingestion_events(story_id);
CREATE INDEX idx_rag_ingestion_events_date ON rag_ingestion_events(created_at DESC);
CREATE INDEX idx_rag_ingestion_events_method ON rag_ingestion_events(ingestion_method);
CREATE INDEX idx_rag_ingestion_events_embedding ON rag_ingestion_events(embedding_generated);

-- ============================================================================
-- Batch Ingestion Statistics
-- ============================================================================

-- Track batch ingestion operations and their results
CREATE TABLE IF NOT EXISTS rag_ingestion_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Batch information
  batch_name VARCHAR(255) NOT NULL,
  batch_number INTEGER,
  source_type VARCHAR(50), -- 'generation', 'migration', 'import'
  
  -- Statistics
  total_submitted INTEGER DEFAULT 0,
  total_ingested INTEGER DEFAULT 0,
  total_skipped INTEGER DEFAULT 0,
  total_failed INTEGER DEFAULT 0,
  
  -- Performance metrics
  start_timestamp TIMESTAMP NOT NULL,
  end_timestamp TIMESTAMP,
  total_duration_ms INTEGER,
  avg_embedding_time_ms NUMERIC(10, 2),
  
  -- Details
  error_summary JSONB, -- e.g., {"api_errors": 5, "validation_errors": 2}
  success_rate NUMERIC(5, 2), -- percentage
  
  -- Processing options
  retry_failed BOOLEAN DEFAULT false,
  retry_attempts INTEGER DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for batch querying
CREATE INDEX idx_rag_ingestion_batches_source ON rag_ingestion_batches(source_type);
CREATE INDEX idx_rag_ingestion_batches_date ON rag_ingestion_batches(created_at DESC);
CREATE INDEX idx_rag_ingestion_batches_status ON rag_ingestion_batches(end_timestamp);

-- ============================================================================
-- Ingestion Performance Metrics
-- ============================================================================

-- Daily/hourly aggregation of ingestion metrics for dashboards
CREATE TABLE IF NOT EXISTS rag_ingestion_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  metric_date DATE NOT NULL,
  metric_hour INTEGER, -- 0-23, NULL if daily
  
  -- Volume metrics
  total_ingested INTEGER DEFAULT 0,
  total_failed INTEGER DEFAULT 0,
  success_rate NUMERIC(5, 2),
  
  -- Performance metrics
  avg_ingestion_time_ms NUMERIC(10, 2),
  avg_embedding_time_ms NUMERIC(10, 2),
  median_ingestion_time_ms NUMERIC(10, 2),
  
  -- Quality metrics
  avg_quality_score NUMERIC(5, 2),
  avg_confidence_score NUMERIC(5, 2),
  
  -- Domain distribution
  domain_distribution JSONB, -- e.g., {"ecommerce": 50, "banking": 30}
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE(metric_date, metric_hour)
);

-- Indexes for time-series queries
CREATE INDEX idx_rag_ingestion_metrics_date ON rag_ingestion_metrics(metric_date DESC);
CREATE INDEX idx_rag_ingestion_metrics_hour ON rag_ingestion_metrics(metric_date, metric_hour);

-- ============================================================================
-- MongoDB Ingestion Synchronization
-- ============================================================================

-- Track MongoDB ingestion sync status for troubleshooting
CREATE TABLE IF NOT EXISTS rag_mongodb_sync_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Sync information
  test_case_id UUID NOT NULL,
  mongodb_document_id VARCHAR(255),
  
  -- Status
  sync_status VARCHAR(50) NOT NULL DEFAULT 'pending', -- pending, synced, error, orphaned
  last_sync_timestamp TIMESTAMP,
  
  -- MongoDB details
  collection_name VARCHAR(100) DEFAULT 'testcases',
  database_name VARCHAR(100) DEFAULT 'db_testcases',
  vector_indexed BOOLEAN DEFAULT false,
  bm25_indexed BOOLEAN DEFAULT false,
  
  -- Error tracking
  sync_error_message TEXT,
  sync_retry_count INTEGER DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT fk_sync_test_case FOREIGN KEY (test_case_id) REFERENCES test_cases(id) ON DELETE CASCADE
);

-- Indexes for sync tracking
CREATE INDEX idx_rag_mongodb_sync_status ON rag_mongodb_sync_status(sync_status);
CREATE INDEX idx_rag_mongodb_sync_test_case ON rag_mongodb_sync_status(test_case_id);
CREATE INDEX idx_rag_mongodb_sync_date ON rag_mongodb_sync_status(last_sync_timestamp DESC);

-- ============================================================================
-- View: Ingestion Status Summary
-- ============================================================================

-- Quick view of ingestion status across all test cases
CREATE OR REPLACE VIEW rag_ingestion_status_summary AS
SELECT
  COUNT(*) as total_test_cases,
  SUM(CASE WHEN ie.ingestion_status = 'ingested' THEN 1 ELSE 0 END) as ingested_count,
  SUM(CASE WHEN ie.ingestion_status = 'failed' THEN 1 ELSE 0 END) as failed_count,
  SUM(CASE WHEN ie.ingestion_status = 'pending' THEN 1 ELSE 0 END) as pending_count,
  SUM(CASE WHEN ie.ingestion_status = 'skipped' THEN 1 ELSE 0 END) as skipped_count,
  ROUND(100.0 * SUM(CASE WHEN ie.ingestion_status = 'ingested' THEN 1 ELSE 0 END) / COUNT(*), 2) as ingestion_success_rate,
  AVG(CASE WHEN ie.ingestion_status = 'ingested' THEN ie.embedding_dimensions ELSE NULL END) as avg_embedding_dimensions,
  COUNT(DISTINCT ie.story_id) as total_stories
FROM rag_ingestion_events ie;

-- ============================================================================
-- View: Recent Ingestion Activity
-- ============================================================================

-- View of recent ingestion activity for dashboard
CREATE OR REPLACE VIEW rag_recent_ingestion_activity AS
SELECT
  ie.id,
  ie.test_case_id,
  ie.story_id,
  ie.test_case_title,
  ie.ingestion_status,
  ie.ingestion_timestamp,
  ie.quality_score,
  ie.confidence_score,
  ie.domain,
  ie.scenario_type,
  ie.created_at,
  ib.batch_name,
  ib.source_type
FROM rag_ingestion_events ie
LEFT JOIN rag_ingestion_batches ib ON DATE(ie.created_at) = ib.start_timestamp::date
ORDER BY ie.created_at DESC
LIMIT 1000;
