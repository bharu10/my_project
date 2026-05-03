-- migrations/001_create_test_scripts_table.sql
CREATE TABLE IF NOT EXISTS test_scripts (
  id uuid PRIMARY KEY,
  story_id uuid REFERENCES stories(id) ON DELETE CASCADE,
  name text,
  script_text text,
  language varchar(32),
  framework varchar(32),
  format varchar(32),
  confidence numeric DEFAULT 0,
  metadata jsonb DEFAULT '{}',
  status varchar(32) DEFAULT 'generated',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_test_scripts_story_id ON test_scripts(story_id);
