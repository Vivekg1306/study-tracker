-- Stage 2: Gamification System - Database Schema
-- Run this in Supabase SQL Editor after 002_add_missing_foreign_keys.sql

-- 1. Add is_extra_study column to sessions
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS is_extra_study BOOLEAN DEFAULT false;

-- 2. Streaks Table
CREATE TABLE IF NOT EXISTS streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak INT DEFAULT 0,
  longest_streak INT DEFAULT 0,
  last_study_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_streaks_user_id ON streaks(user_id);

-- 3. User Progress/XP Table
CREATE TABLE IF NOT EXISTS user_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  total_xp INT DEFAULT 0,
  level INT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id);

-- 4. Achievements/Badges Table
CREATE TABLE IF NOT EXISTS achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  xp_reward INT DEFAULT 0,
  condition JSONB, -- e.g., {"type": "streak", "value": 7}
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. User Achievements Table
CREATE TABLE IF NOT EXISTS user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id UUID REFERENCES achievements(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON user_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_user_achievements_achievement_id ON user_achievements(achievement_id);

-- 6. Quizzes Table
CREATE TABLE IF NOT EXISTS quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id UUID REFERENCES topics(id) ON DELETE CASCADE,
  questions JSONB NOT NULL, -- Array of {question, options: [], correctAnswer: index}
  difficulty TEXT DEFAULT 'medium', -- easy, medium, hard
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quizzes_topic_id ON quizzes(topic_id);

-- 7. Quiz Attempts Table
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE,
  score INT NOT NULL,
  total_questions INT NOT NULL,
  answers JSONB, -- Array of user's answers
  completed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_id ON quiz_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_quiz_id ON quiz_attempts(quiz_id);

-- 8. Insert default achievements
INSERT INTO achievements (name, description, icon, xp_reward, condition) VALUES
  ('First Steps', 'Complete your first topic', '🎯', 10, '{"type": "topics_completed", "value": 1}'),
  ('Week Warrior', 'Study for 7 days in a row', '🔥', 100, '{"type": "streak", "value": 7}'),
  ('Early Bird', 'Study before 9 AM', '🌅', 5, '{"type": "early_study", "value": true}'),
  ('Marathon', 'Study for 2+ hours in one day', '⚡', 20, '{"type": "daily_minutes", "value": 120}'),
  ('Dedicated Learner', 'Complete 10 topics', '📚', 50, '{"type": "topics_completed", "value": 10}'),
  ('Speed Demon', 'Complete a topic in under 30 minutes', '⚡', 15, '{"type": "topic_speed", "value": 30}'),
  ('Consistency King', 'Study 30 days in a row', '👑', 500, '{"type": "streak", "value": 30}'),
  ('Master Learner', 'Reach level 10', '🏆', 200, '{"type": "level", "value": 10}'),
  ('Quiz Master', 'Score 100% on a quiz', '🎓', 25, '{"type": "quiz_perfect", "value": true}'),
  ('Knowledge Seeker', 'Complete 5 quizzes', '📝', 50, '{"type": "quizzes_completed", "value": 5}')
ON CONFLICT DO NOTHING;

-- 9. Row Level Security Policies
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;

-- Streaks policies
CREATE POLICY "Users can view their own streak"
  ON streaks FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own streak"
  ON streaks FOR ALL
  USING (auth.uid() = user_id);

-- User progress policies
CREATE POLICY "Users can view their own progress"
  ON user_progress FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own progress"
  ON user_progress FOR ALL
  USING (auth.uid() = user_id);

-- Achievements are public
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view achievements"
  ON achievements FOR SELECT
  USING (true);

-- User achievements policies
CREATE POLICY "Users can view their own achievements"
  ON user_achievements FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own achievements"
  ON user_achievements FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Quiz attempts policies
CREATE POLICY "Users can view their own quiz attempts"
  ON quiz_attempts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own quiz attempts"
  ON quiz_attempts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Quizzes inherit security through topics

-- 10. Functions for auto-updating streaks
CREATE OR REPLACE FUNCTION update_streak()
RETURNS TRIGGER AS $$
BEGIN
  -- Update streak when a new session is added
  INSERT INTO streaks (user_id, current_streak, longest_streak, last_study_date)
  VALUES (
    NEW.user_id,
    1,
    1,
    NEW.date
  )
  ON CONFLICT (user_id) DO UPDATE SET
    current_streak = CASE
      WHEN streaks.last_study_date = NEW.date THEN streaks.current_streak
      WHEN streaks.last_study_date = NEW.date - INTERVAL '1 day' THEN streaks.current_streak + 1
      ELSE 1
    END,
    longest_streak = GREATEST(
      streaks.longest_streak,
      CASE
        WHEN streaks.last_study_date = NEW.date - INTERVAL '1 day' THEN streaks.current_streak + 1
        ELSE 1
      END
    ),
    last_study_date = NEW.date,
    updated_at = NOW();
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update streak on new session
DROP TRIGGER IF EXISTS trigger_update_streak ON sessions;
CREATE TRIGGER trigger_update_streak
  AFTER INSERT ON sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_streak();

COMMENT ON TABLE streaks IS 'Tracks user study streaks';
COMMENT ON TABLE user_progress IS 'Stores user XP and level information';
COMMENT ON TABLE achievements IS 'Available achievements/badges';
COMMENT ON TABLE user_achievements IS 'Achievements earned by users';
COMMENT ON TABLE quizzes IS 'AI-generated quizzes for topics';
COMMENT ON TABLE quiz_attempts IS 'User quiz attempt history';

