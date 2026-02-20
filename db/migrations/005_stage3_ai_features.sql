-- Stage 3: AI-Powered Features Migration
-- Run this SQL in Supabase SQL Editor after 004_notes_system.sql

-- ========================================
-- 1. CACHED AI SUMMARIES
-- ========================================
CREATE TABLE IF NOT EXISTS note_summaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id uuid REFERENCES notes(id) ON DELETE CASCADE UNIQUE,
  summary text NOT NULL,
  key_points text[] DEFAULT ARRAY[]::text[],
  concepts text[] DEFAULT ARRAY[]::text[],
  model_used text DEFAULT 'gpt-3.5-turbo',
  tokens_used int,
  cost_usd decimal(10, 6),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_note_summaries_note_id ON note_summaries(note_id);

-- ========================================
-- 2. FLASHCARDS WITH SPACED REPETITION
-- ========================================
CREATE TABLE IF NOT EXISTS flashcards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  note_id uuid REFERENCES notes(id) ON DELETE CASCADE,
  skill_id uuid REFERENCES skills(id) ON DELETE CASCADE,
  topic_id uuid REFERENCES topics(id) ON DELETE CASCADE,
  question text NOT NULL,
  answer text NOT NULL,
  
  -- Spaced Repetition Algorithm (SM-2)
  last_reviewed timestamptz,
  next_review timestamptz,
  ease_factor decimal DEFAULT 2.5,  -- Difficulty rating (1.3 to 2.5+)
  repetitions int DEFAULT 0,         -- Number of successful repetitions
  interval_days int DEFAULT 1,       -- Current interval
  
  -- Performance tracking
  total_reviews int DEFAULT 0,
  correct_reviews int DEFAULT 0,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_flashcards_user_id ON flashcards(user_id);
CREATE INDEX idx_flashcards_note_id ON flashcards(note_id);
CREATE INDEX idx_flashcards_next_review ON flashcards(user_id, next_review) WHERE next_review IS NOT NULL;
CREATE INDEX idx_flashcards_skill_id ON flashcards(skill_id);

-- ========================================
-- 3. FLASHCARD REVIEWS (History)
-- ========================================
CREATE TABLE IF NOT EXISTS flashcard_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  flashcard_id uuid REFERENCES flashcards(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  quality int NOT NULL CHECK (quality BETWEEN 0 AND 5), -- 0=complete blackout, 5=perfect recall
  time_spent_seconds int,
  reviewed_at timestamptz DEFAULT now()
);

CREATE INDEX idx_flashcard_reviews_flashcard ON flashcard_reviews(flashcard_id);
CREATE INDEX idx_flashcard_reviews_user ON flashcard_reviews(user_id, reviewed_at);

-- ========================================
-- 4. AI LEARNING PLANS
-- ========================================
CREATE TABLE IF NOT EXISTS learning_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  skill_id uuid REFERENCES skills(id) ON DELETE CASCADE,
  
  -- User input
  goal_description text NOT NULL,
  target_days int NOT NULL,
  hours_per_day decimal NOT NULL,
  current_level text DEFAULT 'beginner' CHECK (current_level IN ('beginner', 'intermediate', 'advanced')),
  
  -- Generated plan
  generated_plan jsonb NOT NULL, -- Full plan structure from AI
  
  -- Status
  status text DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused', 'abandoned')),
  completion_percentage decimal DEFAULT 0,
  
  -- Metadata
  model_used text DEFAULT 'gpt-4',
  tokens_used int,
  cost_usd decimal(10, 6),
  
  started_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_learning_plans_user ON learning_plans(user_id, status);
CREATE INDEX idx_learning_plans_skill ON learning_plans(skill_id);

-- ========================================
-- 5. STUDY SUGGESTIONS (AI Recommendations)
-- ========================================
CREATE TABLE IF NOT EXISTS study_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  
  -- Suggestion details
  suggestion_type text NOT NULL CHECK (suggestion_type IN ('review', 'continue', 'new', 'timing', 'weak_area')),
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  message text NOT NULL,
  
  -- Context
  skill_id uuid REFERENCES skills(id) ON DELETE CASCADE,
  topic_id uuid REFERENCES topics(id) ON DELETE CASCADE,
  action_url text,
  
  -- User interaction
  action_taken boolean DEFAULT false,
  dismissed boolean DEFAULT false,
  acted_at timestamptz,
  
  -- Metadata
  relevance_score decimal, -- How relevant this suggestion is (0-1)
  expires_at timestamptz,  -- When this suggestion is no longer relevant
  
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_study_suggestions_user ON study_suggestions(user_id, created_at DESC);
CREATE INDEX idx_study_suggestions_active ON study_suggestions(user_id, expires_at) WHERE action_taken = false AND dismissed = false;

-- ========================================
-- 6. PERFORMANCE ANALYTICS (Enhanced)
-- ========================================
CREATE TABLE IF NOT EXISTS performance_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  
  -- Computed metrics
  total_study_time_minutes int DEFAULT 0,
  avg_session_duration_minutes decimal,
  total_sessions int DEFAULT 0,
  topics_completed int DEFAULT 0,
  quiz_attempts int DEFAULT 0,
  avg_quiz_score decimal,
  
  -- Behavioral patterns
  best_study_hour int, -- 0-23
  most_productive_day text, -- 'Monday', 'Tuesday', etc.
  avg_focus_time_minutes decimal,
  
  -- Improvements
  improvement_areas text[], -- Topics/skills where user improved
  weak_areas text[],         -- Topics/skills needing attention
  
  -- Generated insights
  ai_insights text[],         -- AI-generated insights
  recommendations text[],     -- AI recommendations
  
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_performance_insights_user ON performance_insights(user_id, period_end DESC);
CREATE UNIQUE INDEX idx_performance_insights_user_period ON performance_insights(user_id, period_start, period_end);

-- ========================================
-- 7. EMAIL REPORTS QUEUE
-- ========================================
CREATE TABLE IF NOT EXISTS email_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  
  -- Report details
  report_type text NOT NULL CHECK (report_type IN ('weekly', 'monthly', 'achievement', 'reminder')),
  subject text NOT NULL,
  content_html text NOT NULL,
  content_text text,
  
  -- Delivery status
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  sent_at timestamptz,
  error_message text,
  retries int DEFAULT 0,
  
  -- Scheduling
  scheduled_for timestamptz,
  
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_email_reports_user ON email_reports(user_id);
CREATE INDEX idx_email_reports_pending ON email_reports(status, scheduled_for) WHERE status = 'pending';

-- ========================================
-- 8. STUDY PATTERNS (Automatic Detection)
-- ========================================
CREATE TABLE IF NOT EXISTS study_patterns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  
  -- Pattern type
  pattern_type text NOT NULL CHECK (pattern_type IN (
    'best_time',
    'session_length',
    'topic_preference',
    'learning_speed',
    'retention_rate'
  )),
  
  -- Pattern data
  pattern_data jsonb NOT NULL,
  confidence_score decimal CHECK (confidence_score BETWEEN 0 AND 1),
  
  -- Metadata
  detected_at timestamptz DEFAULT now(),
  last_updated timestamptz DEFAULT now(),
  samples_count int DEFAULT 1
);

CREATE INDEX idx_study_patterns_user ON study_patterns(user_id, pattern_type);

-- ========================================
-- 9. WEAK AREAS TRACKING
-- ========================================
CREATE TABLE IF NOT EXISTS weak_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  topic_id uuid REFERENCES topics(id) ON DELETE CASCADE,
  skill_id uuid REFERENCES skills(id) ON DELETE CASCADE,
  
  -- Performance metrics
  avg_quiz_score decimal,
  total_attempts int DEFAULT 0,
  time_since_last_study_days int,
  
  -- Priority
  priority_score decimal, -- Calculated based on performance + recency
  
  -- Status
  status text DEFAULT 'needs_review' CHECK (status IN ('needs_review', 'reviewing', 'improved', 'mastered')),
  
  -- Recommendations
  suggested_action text,
  recommended_resources text[],
  
  first_detected timestamptz DEFAULT now(),
  last_checked timestamptz DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX idx_weak_areas_user ON weak_areas(user_id, status);
CREATE INDEX idx_weak_areas_priority ON weak_areas(user_id, priority_score DESC) WHERE status IN ('needs_review', 'reviewing');
CREATE UNIQUE INDEX idx_weak_areas_user_topic ON weak_areas(user_id, topic_id) WHERE status != 'mastered';

-- ========================================
-- 10. AI USAGE TRACKING (Cost Control)
-- ========================================
CREATE TABLE IF NOT EXISTS ai_usage_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  
  -- API call details
  feature text NOT NULL, -- 'summarize', 'flashcards', 'quiz', 'learning_plan'
  model text NOT NULL,   -- 'gpt-3.5-turbo', 'gpt-4'
  
  -- Usage metrics
  prompt_tokens int,
  completion_tokens int,
  total_tokens int,
  cost_usd decimal(10, 6),
  
  -- Response time
  response_time_ms int,
  
  -- Cache hit
  cache_hit boolean DEFAULT false,
  
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_ai_usage_user ON ai_usage_log(user_id, created_at DESC);
CREATE INDEX idx_ai_usage_feature ON ai_usage_log(feature, created_at DESC);

-- ========================================
-- 11. RLS (Row Level Security) POLICIES
-- ========================================

-- Note Summaries
ALTER TABLE note_summaries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view summaries of their notes"
  ON note_summaries FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM notes
      WHERE notes.id = note_summaries.note_id
      AND notes.user_id = auth.uid()
    )
  );

-- Flashcards
ALTER TABLE flashcards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own flashcards"
  ON flashcards FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own flashcards"
  ON flashcards FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own flashcards"
  ON flashcards FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own flashcards"
  ON flashcards FOR DELETE
  USING (auth.uid() = user_id);

-- Learning Plans
ALTER TABLE learning_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own learning plans"
  ON learning_plans FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own learning plans"
  ON learning_plans FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own learning plans"
  ON learning_plans FOR UPDATE
  USING (auth.uid() = user_id);

-- Study Suggestions
ALTER TABLE study_suggestions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own suggestions"
  ON study_suggestions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own suggestions"
  ON study_suggestions FOR UPDATE
  USING (auth.uid() = user_id);

-- Performance Insights
ALTER TABLE performance_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own insights"
  ON performance_insights FOR SELECT
  USING (auth.uid() = user_id);

-- Weak Areas
ALTER TABLE weak_areas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own weak areas"
  ON weak_areas FOR SELECT
  USING (auth.uid() = user_id);

-- ========================================
-- 12. HELPER FUNCTIONS
-- ========================================

-- Function to update flashcard based on review quality (SM-2 Algorithm)
CREATE OR REPLACE FUNCTION update_flashcard_spaced_repetition(
  p_flashcard_id uuid,
  p_quality int -- 0-5 scale
) RETURNS void AS $$
DECLARE
  v_ease_factor decimal;
  v_repetitions int;
  v_interval_days int;
BEGIN
  SELECT ease_factor, repetitions, interval_days
  INTO v_ease_factor, v_repetitions, v_interval_days
  FROM flashcards
  WHERE id = p_flashcard_id;

  -- Update ease factor
  v_ease_factor := v_ease_factor + (0.1 - (5 - p_quality) * (0.08 + (5 - p_quality) * 0.02));
  
  IF v_ease_factor < 1.3 THEN
    v_ease_factor := 1.3;
  END IF;

  -- Update repetitions and interval
  IF p_quality < 3 THEN
    -- Incorrect response - reset
    v_repetitions := 0;
    v_interval_days := 1;
  ELSE
    -- Correct response
    v_repetitions := v_repetitions + 1;
    
    IF v_repetitions = 1 THEN
      v_interval_days := 1;
    ELSIF v_repetitions = 2 THEN
      v_interval_days := 6;
    ELSE
      v_interval_days := ROUND(v_interval_days * v_ease_factor);
    END IF;
  END IF;

  -- Update flashcard
  UPDATE flashcards
  SET
    ease_factor = v_ease_factor,
    repetitions = v_repetitions,
    interval_days = v_interval_days,
    last_reviewed = now(),
    next_review = now() + (v_interval_days || ' days')::interval,
    total_reviews = total_reviews + 1,
    correct_reviews = correct_reviews + CASE WHEN p_quality >= 3 THEN 1 ELSE 0 END,
    updated_at = now()
  WHERE id = p_flashcard_id;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate weak areas
CREATE OR REPLACE FUNCTION calculate_weak_areas(p_user_id uuid)
RETURNS TABLE (
  topic_id uuid,
  skill_id uuid,
  avg_score decimal,
  attempts int,
  days_since_study int,
  priority decimal
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    t.id as topic_id,
    t.skill_id,
    COALESCE(AVG((qa.score::decimal / qa.total_questions) * 100), 0) as avg_score,
    COUNT(qa.id)::int as attempts,
    COALESCE(
      EXTRACT(DAY FROM (now() - MAX(s.date)))::int,
      999
    ) as days_since_study,
    -- Priority score: lower quiz scores + more days = higher priority
    (
      (100 - COALESCE(AVG((qa.score::decimal / qa.total_questions) * 100), 50)) * 0.7 +
      LEAST(COALESCE(EXTRACT(DAY FROM (now() - MAX(s.date)))::int, 30), 30) * 0.3
    ) as priority
  FROM topics t
  LEFT JOIN quiz_attempts qa ON qa.topic_id = t.id AND qa.user_id = p_user_id
  LEFT JOIN sessions s ON s.topic_id = t.id AND s.user_id = p_user_id
  WHERE t.user_id = p_user_id
  GROUP BY t.id, t.skill_id
  HAVING
    COALESCE(AVG((qa.score::decimal / qa.total_questions) * 100), 0) < 70
    OR COALESCE(EXTRACT(DAY FROM (now() - MAX(s.date)))::int, 999) > 7
  ORDER BY priority DESC;
END;
$$ LANGUAGE plpgsql;

-- ========================================
-- 13. TRIGGERS
-- ========================================

-- Auto-update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_note_summaries_updated_at
  BEFORE UPDATE ON note_summaries
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_flashcards_updated_at
  BEFORE UPDATE ON flashcards
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_learning_plans_updated_at
  BEFORE UPDATE ON learning_plans
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ========================================
-- MIGRATION COMPLETE
-- ========================================

-- Verify tables created
SELECT 'Stage 3 AI features migration complete!' as status;
SELECT COUNT(*) as note_summaries_count FROM note_summaries;
SELECT COUNT(*) as flashcards_count FROM flashcards;
SELECT COUNT(*) as learning_plans_count FROM learning_plans;
SELECT COUNT(*) as study_suggestions_count FROM study_suggestions;

