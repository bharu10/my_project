-- Feature Files table
CREATE TABLE IF NOT EXISTS feature_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    tags JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, title)
);

-- Feature Scenarios table
CREATE TABLE IF NOT EXISTS feature_scenarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    feature_id UUID NOT NULL REFERENCES feature_files(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    type VARCHAR(50) DEFAULT 'normal', -- 'normal' or 'outline'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Feature Steps table
CREATE TABLE IF NOT EXISTS feature_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scenario_id UUID NOT NULL REFERENCES feature_scenarios(id) ON DELETE CASCADE,
    step_number INT NOT NULL,
    keyword VARCHAR(50) NOT NULL, -- 'Given', 'When', 'Then', 'And', '*'
    text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX idx_feature_files_user_id ON feature_files(user_id);
CREATE INDEX idx_feature_scenarios_feature_id ON feature_scenarios(feature_id);
CREATE INDEX idx_feature_steps_scenario_id ON feature_steps(scenario_id);
CREATE INDEX idx_feature_steps_step_number ON feature_steps(scenario_id, step_number);
