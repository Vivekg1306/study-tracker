-- Migration: 007_enhanced_features.sql
-- Description: Add tables for goals, resources, user settings, and daily challenges
-- Date: 2024

-- ============================================
-- 1. USER SETTINGS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS user_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Theme settings
    theme VARCHAR(20) DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
    accent_color VARCHAR(20) DEFAULT 'violet' CHECK (accent_color IN ('violet', 'blue', 'emerald', 'rose', 'amber', 'cyan')),
    
    -- Notification settings
    notify_study_reminders BOOLEAN DEFAULT true,
    notify_daily_challenges BOOLEAN DEFAULT true,
    notify_achievements BOOLEAN DEFAULT true,
    notify_streak_alerts BOOLEAN DEFAULT true,
    sound_enabled BOOLEAN DEFAULT true,
    
    -- Pomodoro settings
    pomodoro_focus_duration INTEGER DEFAULT 25,
    pomodoro_short_break INTEGER DEFAULT 5,
    pomodoro_long_break INTEGER DEFAULT 15,
    pomodoro_auto_start_breaks BOOLEAN DEFAULT false,
    pomodoro_auto_start_pomodoros BOOLEAN DEFAULT false,
    
    -- Accessibility settings
    reduced_motion BOOLEAN DEFAULT false,
    high_contrast BOOLEAN DEFAULT false,
    font_size VARCHAR(10) DEFAULT 'medium' CHECK (font_size IN ('small', 'medium', 'large')),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id)
);

-- ============================================
-- 2. GOALS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Goal type and tracking
    goal_type VARCHAR(20) NOT NULL CHECK (goal_type IN ('daily', 'weekly', 'monthly', 'custom')),
    target_value INTEGER NOT NULL,
    current_value INTEGER DEFAULT 0,
    unit VARCHAR(20) NOT NULL CHECK (unit IN ('minutes', 'sessions', 'skills', 'flashcards', 'topics')),
    
    -- Optional skill association
    skill_id UUID REFERENCES skills(id) ON DELETE SET NULL,
    
    -- Dates
    start_date DATE DEFAULT CURRENT_DATE,
    end_date DATE, -- NULL for recurring goals
    deadline TIMESTAMPTZ, -- For custom goals
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    is_completed BOOLEAN DEFAULT false,
    completed_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_goals_user_id ON goals(user_id);
CREATE INDEX idx_goals_skill_id ON goals(skill_id);
CREATE INDEX idx_goals_active ON goals(user_id, is_active);

-- ============================================
-- 3. RESOURCES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Optional associations
    skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
    topic_id UUID REFERENCES topics(id) ON DELETE CASCADE,
    
    -- Resource details
    title VARCHAR(255) NOT NULL,
    url TEXT NOT NULL,
    resource_type VARCHAR(20) NOT NULL CHECK (resource_type IN ('video', 'article', 'course', 'book', 'documentation', 'other')),
    description TEXT,
    notes TEXT,
    
    -- Progress tracking
    is_completed BOOLEAN DEFAULT false,
    completed_at TIMESTAMPTZ,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    
    -- Ordering
    sort_order INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_resources_user_id ON resources(user_id);
CREATE INDEX idx_resources_skill_id ON resources(skill_id);
CREATE INDEX idx_resources_topic_id ON resources(topic_id);

-- ============================================
-- 4. DAILY CHALLENGES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS daily_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Challenge details
    challenge_date DATE NOT NULL DEFAULT CURRENT_DATE,
    challenge_id VARCHAR(50) NOT NULL, -- e.g., 'study_30', 'sessions_3'
    challenge_type VARCHAR(20) NOT NULL CHECK (challenge_type IN ('study_time', 'sessions', 'flashcards', 'quiz', 'streak')),
    
    -- Targets and progress
    target_value INTEGER NOT NULL,
    current_value INTEGER DEFAULT 0,
    xp_reward INTEGER NOT NULL,
    
    -- Status
    is_completed BOOLEAN DEFAULT false,
    completed_at TIMESTAMPTZ,
    xp_claimed BOOLEAN DEFAULT false,
    claimed_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id, challenge_date, challenge_id)
);

CREATE INDEX idx_daily_challenges_user_date ON daily_challenges(user_id, challenge_date);

-- ============================================
-- 5. POMODORO SESSIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS pomodoro_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    skill_id UUID REFERENCES skills(id) ON DELETE SET NULL,
    topic_id UUID REFERENCES topics(id) ON DELETE SET NULL,
    
    -- Session details
    session_date DATE NOT NULL DEFAULT CURRENT_DATE,
    focus_duration INTEGER NOT NULL, -- in minutes
    break_duration INTEGER DEFAULT 0, -- in minutes
    sessions_completed INTEGER DEFAULT 1,
    
    -- Ambient sound used
    ambient_sound VARCHAR(20),
    
    -- Notes
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_pomodoro_sessions_user_id ON pomodoro_sessions(user_id);
CREATE INDEX idx_pomodoro_sessions_skill_id ON pomodoro_sessions(skill_id);
CREATE INDEX idx_pomodoro_sessions_date ON pomodoro_sessions(user_id, session_date);

-- ============================================
-- 6. ROW LEVEL SECURITY POLICIES
-- ============================================

-- User Settings RLS
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own settings"
    ON user_settings FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own settings"
    ON user_settings FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own settings"
    ON user_settings FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own settings"
    ON user_settings FOR DELETE
    USING (auth.uid() = user_id);

-- Goals RLS
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own goals"
    ON goals FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own goals"
    ON goals FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own goals"
    ON goals FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own goals"
    ON goals FOR DELETE
    USING (auth.uid() = user_id);

-- Resources RLS
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own resources"
    ON resources FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own resources"
    ON resources FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own resources"
    ON resources FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own resources"
    ON resources FOR DELETE
    USING (auth.uid() = user_id);

-- Daily Challenges RLS
ALTER TABLE daily_challenges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own challenges"
    ON daily_challenges FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own challenges"
    ON daily_challenges FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own challenges"
    ON daily_challenges FOR UPDATE
    USING (auth.uid() = user_id);

-- Pomodoro Sessions RLS
ALTER TABLE pomodoro_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own pomodoro sessions"
    ON pomodoro_sessions FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own pomodoro sessions"
    ON pomodoro_sessions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- ============================================
-- 7. HELPER FUNCTIONS
-- ============================================

-- Function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_user_settings_updated_at
    BEFORE UPDATE ON user_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_goals_updated_at
    BEFORE UPDATE ON goals
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_resources_updated_at
    BEFORE UPDATE ON resources
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_daily_challenges_updated_at
    BEFORE UPDATE ON daily_challenges
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate goal progress based on goal type
CREATE OR REPLACE FUNCTION calculate_goal_progress(
    p_user_id UUID,
    p_goal_id UUID
) RETURNS INTEGER AS $$
DECLARE
    v_goal goals%ROWTYPE;
    v_progress INTEGER := 0;
    v_start_date DATE;
    v_end_date DATE;
BEGIN
    SELECT * INTO v_goal FROM goals WHERE id = p_goal_id AND user_id = p_user_id;
    
    IF NOT FOUND THEN
        RETURN 0;
    END IF;
    
    -- Determine date range based on goal type
    CASE v_goal.goal_type
        WHEN 'daily' THEN
            v_start_date := CURRENT_DATE;
            v_end_date := CURRENT_DATE;
        WHEN 'weekly' THEN
            v_start_date := date_trunc('week', CURRENT_DATE)::DATE;
            v_end_date := (date_trunc('week', CURRENT_DATE) + INTERVAL '6 days')::DATE;
        WHEN 'monthly' THEN
            v_start_date := date_trunc('month', CURRENT_DATE)::DATE;
            v_end_date := (date_trunc('month', CURRENT_DATE) + INTERVAL '1 month' - INTERVAL '1 day')::DATE;
        ELSE
            v_start_date := v_goal.start_date;
            v_end_date := COALESCE(v_goal.end_date, CURRENT_DATE);
    END CASE;
    
    -- Calculate progress based on unit
    CASE v_goal.unit
        WHEN 'minutes' THEN
            SELECT COALESCE(SUM(duration_minutes), 0) INTO v_progress
            FROM sessions
            WHERE user_id = p_user_id
              AND date >= v_start_date
              AND date <= v_end_date
              AND (v_goal.skill_id IS NULL OR skill_id = v_goal.skill_id);
        WHEN 'sessions' THEN
            SELECT COUNT(*) INTO v_progress
            FROM sessions
            WHERE user_id = p_user_id
              AND date >= v_start_date
              AND date <= v_end_date
              AND (v_goal.skill_id IS NULL OR skill_id = v_goal.skill_id);
        WHEN 'flashcards' THEN
            SELECT COALESCE(SUM(cards_reviewed), 0) INTO v_progress
            FROM flashcard_reviews
            WHERE user_id = p_user_id
              AND review_date >= v_start_date
              AND review_date <= v_end_date;
        WHEN 'topics' THEN
            SELECT COUNT(*) INTO v_progress
            FROM topics t
            JOIN roadmaps r ON t.roadmap_id = r.id
            JOIN skills s ON r.skill_id = s.id
            WHERE s.user_id = p_user_id
              AND t.completed_at IS NOT NULL
              AND t.completed_at::DATE >= v_start_date
              AND t.completed_at::DATE <= v_end_date;
        ELSE
            v_progress := v_goal.current_value;
    END CASE;
    
    RETURN v_progress;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 8. ADD COMMENTS
-- ============================================

COMMENT ON TABLE user_settings IS 'Stores user preferences and settings for the application';
COMMENT ON TABLE goals IS 'User-defined study goals with various tracking options';
COMMENT ON TABLE resources IS 'Learning resources saved by users for skills and topics';
COMMENT ON TABLE daily_challenges IS 'Daily challenges assigned to users with progress tracking';
COMMENT ON TABLE pomodoro_sessions IS 'Tracked pomodoro focus sessions';

