-- migrations/004_make_story_id_optional_in_automation_recordings.sql
-- Make story_id optional to allow recordings without an associated story
ALTER TABLE automation_recordings
  ALTER COLUMN story_id DROP NOT NULL;

-- Add a new column to track if recording is standalone (not tied to a story)
ALTER TABLE automation_recordings
  ADD COLUMN IF NOT EXISTS is_standalone BOOLEAN DEFAULT true;

-- Update existing records with story_id to be non-standalone
UPDATE automation_recordings SET is_standalone = false WHERE story_id IS NOT NULL;

-- Create an index for standalone recordings
CREATE INDEX IF NOT EXISTS idx_automation_recordings_standalone ON automation_recordings(is_standalone);
