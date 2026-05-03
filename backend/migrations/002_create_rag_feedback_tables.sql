-- backend/migrations/002_create_rag_feedback_tables.sql

-- ============================================================================
-- RAG Feedback & Analytics Tables
-- ============================================================================

-- Table to store user feedback on generated test cases
CREATE TABLE IF NOT EXISTS rag_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  story_id UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  test_case_id UUID NOT NULL,
  
  -- Feedback data
  is_useful BOOLEAN NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  notes TEXT,
  
  -- Metadata
  rag_enhanced BOOLEAN DEFAULT false,
  retrieved_documents JSONB,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  feedback_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for efficient querying
CREATE INDEX idx_rag_feedback_user_id ON rag_feedback(user_id);
CREATE INDEX idx_rag_feedback_story_id ON rag_feedback(story_id);
CREATE INDEX idx_rag_feedback_test_case_id ON rag_feedback(test_case_id);
CREATE INDEX idx_rag_feedback_date ON rag_feedback(feedback_date DESC);
CREATE INDEX idx_rag_feedback_rating ON rag_feedback(rating);

-- Table to store RAG query execution logs
CREATE TABLE IF NOT EXISTS rag_query_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  
  -- Query information
  query_text TEXT NOT NULL,
  search_method VARCHAR(50) NOT NULL, -- 'vector', 'keyword', 'hybrid'
  
  -- Performance metrics
  execution_time INTEGER NOT NULL, -- milliseconds
  results_count INTEGER DEFAULT 0,
  is_successful BOOLEAN DEFAULT true,
  
  -- Domain information
  domain VARCHAR(100),
  error_message TEXT,
  
  -- Timestamps
  query_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for efficient querying
CREATE INDEX idx_rag_query_logs_user_id ON rag_query_logs(user_id);
CREATE INDEX idx_rag_query_logs_date ON rag_query_logs(query_date DESC);
CREATE INDEX idx_rag_query_logs_search_method ON rag_query_logs(search_method);
CREATE INDEX idx_rag_query_logs_domain ON rag_query_logs(domain);
CREATE INDEX idx_rag_query_logs_success ON rag_query_logs(is_successful);

-- Table to store RAG ingestion progress and statistics
CREATE TABLE IF NOT EXISTS rag_ingestion_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Batch information
  batch_number INTEGER NOT NULL,
  total_ingested INTEGER DEFAULT 0,
  total_skipped INTEGER DEFAULT 0,
  total_errors INTEGER DEFAULT 0,
  
  -- Domain distribution
  domains_detected JSONB, -- e.g., {"e-commerce": 50, "banking": 30}
  test_level_distribution JSONB, -- e.g., {"unit": 20, "integration": 40}
  framework_distribution JSONB, -- e.g., {"cypress": 30, "playwright": 20}
  
  -- Processing details
  start_time TIMESTAMP,
  end_time TIMESTAMP,
  processing_time_ms INTEGER,
  error_details JSONB,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for efficient querying
CREATE INDEX idx_rag_ingestion_stats_batch ON rag_ingestion_stats(batch_number);
CREATE INDEX idx_rag_ingestion_stats_date ON rag_ingestion_stats(created_at DESC);

-- ============================================================================
-- Aggregate/Summary Tables (for dashboards and analytics)
-- ============================================================================

-- Daily aggregate of feedback metrics
CREATE TABLE IF NOT EXISTS rag_daily_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_date DATE NOT NULL UNIQUE,
  
  -- Feedback metrics
  total_feedbacks INTEGER DEFAULT 0,
  avg_rating NUMERIC(3,2),
  useful_count INTEGER DEFAULT 0,
  
  -- RAG effectiveness
  rag_enhanced_count INTEGER DEFAULT 0,
  rag_useful_count INTEGER DEFAULT 0,
  rag_effectiveness NUMERIC(5,2), -- percentage
  
  -- Query metrics
  total_queries INTEGER DEFAULT 0,
  avg_query_time INTEGER, -- milliseconds
  query_success_rate NUMERIC(5,2), -- percentage
  
  -- User engagement
  unique_users INTEGER DEFAULT 0,
  unique_stories INTEGER DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for efficient date-based queries
CREATE INDEX idx_rag_daily_metrics_date ON rag_daily_metrics(metric_date DESC);

-- ============================================================================
-- Functions for View Generation
-- ============================================================================

-- Function to calculate overall RAG effectiveness
CREATE OR REPLACE FUNCTION calculate_rag_effectiveness(
  p_start_date TIMESTAMP DEFAULT NOW() - INTERVAL '7 days'
)
RETURNS TABLE(
  rag_enhanced_count BIGINT,
  rag_useful_count BIGINT,
  effectiveness_percentage NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(CASE WHEN f.rag_enhanced = true THEN 1 END)::BIGINT,
    COUNT(CASE WHEN f.rag_enhanced = true AND f.is_useful = true THEN 1 END)::BIGINT,
    CASE 
      WHEN COUNT(CASE WHEN f.rag_enhanced = true THEN 1 END) > 0
      THEN (COUNT(CASE WHEN f.rag_enhanced = true AND f.is_useful = true THEN 1 END)::NUMERIC /
            COUNT(CASE WHEN f.rag_enhanced = true THEN 1 END) * 100)
      ELSE 0
    END
  FROM rag_feedback f
  WHERE f.feedback_date > p_start_date;
END;
$$ LANGUAGE plpgsql;

-- Function to get query performance statistics by search method
CREATE OR REPLACE FUNCTION get_query_performance(
  p_days INTEGER DEFAULT 7
)
RETURNS TABLE(
  search_method VARCHAR,
  total_queries BIGINT,
  avg_time NUMERIC,
  success_rate NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ql.search_method,
    COUNT(*)::BIGINT,
    ROUND(AVG(ql.execution_time::NUMERIC), 2),
    ROUND(COUNT(CASE WHEN ql.is_successful = true THEN 1 END)::NUMERIC / 
          COUNT(*) * 100, 2)
  FROM rag_query_logs ql
  WHERE ql.query_date > NOW() - INTERVAL '1 day' * p_days
  GROUP BY ql.search_method;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- Triggers for Automatic Updates
-- ============================================================================

-- Trigger to update rag_feedback updated_at field
CREATE OR REPLACE FUNCTION update_rag_feedback_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER rag_feedback_update_timestamp
BEFORE UPDATE ON rag_feedback
FOR EACH ROW
EXECUTE FUNCTION update_rag_feedback_timestamp();

-- Trigger to update rag_ingestion_stats updated_at field
CREATE OR REPLACE FUNCTION update_rag_ingestion_stats_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER rag_ingestion_stats_update_timestamp
BEFORE UPDATE ON rag_ingestion_stats
FOR EACH ROW
EXECUTE FUNCTION update_rag_ingestion_stats_timestamp();

-- Trigger to update rag_daily_metrics updated_at field
CREATE OR REPLACE FUNCTION update_rag_daily_metrics_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER rag_daily_metrics_update_timestamp
BEFORE UPDATE ON rag_daily_metrics
FOR EACH ROW
EXECUTE FUNCTION update_rag_daily_metrics_timestamp();

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE rag_feedback IS 'Stores user feedback on AI-generated test cases and RAG-enhanced content.';
COMMENT ON TABLE rag_query_logs IS 'Tracks RAG query execution for performance monitoring and analytics.';
COMMENT ON TABLE rag_ingestion_stats IS 'Records statistics from data ingestion batches for monitoring and debugging.';
COMMENT ON TABLE rag_daily_metrics IS 'Aggregated daily metrics for dashboard and trend analysis.';

COMMENT ON COLUMN rag_feedback.rag_enhanced IS 'Whether the test case was generated with RAG context enhancement.';
COMMENT ON COLUMN rag_query_logs.execution_time IS 'Query execution time in milliseconds.';
COMMENT ON COLUMN rag_daily_metrics.rag_effectiveness IS 'Percentage of RAG-enhanced test cases that were marked as useful.';
