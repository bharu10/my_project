-- migrations/003_create_automation_recordings_table.sql
CREATE TABLE IF NOT EXISTS automation_recordings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id UUID NOT NULL REFERENCES user_stories(id) ON DELETE CASCADE,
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

CREATE INDEX IF NOT EXISTS idx_automation_recordings_story_id ON automation_recordings(story_id);
CREATE INDEX IF NOT EXISTS idx_automation_recordings_status ON automation_recordings(status);
CREATE INDEX IF NOT EXISTS idx_automation_recordings_language ON automation_recordings(language);
