-- ================================================
-- STAGE 4: Advanced Features Migration
-- ================================================
-- Features:
-- 1. AI Learning Companion Chatbot
-- 2. Portfolio Export
-- 3. Skill Recommendations
-- 4. YouTube/Course Integration
-- 5. Calendar Sync
-- 6. Progress Journal
-- 7. User Avatars & Profiles
-- ================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ================================================
-- 1. AI LEARNING COMPANION CHATBOT
-- ================================================

-- Chat conversations
CREATE TABLE IF NOT EXISTS chat_conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT DEFAULT 'New Conversation',
  context_summary JSONB, -- Skills, topics mentioned
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat messages
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  context_used JSONB, -- What context was used for this response
  tokens_used INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation ON chat_messages(conversation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_user ON chat_conversations(user_id, updated_at DESC);

-- RLS Policies for chat
ALTER TABLE chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own conversations" ON chat_conversations;
CREATE POLICY "Users can view their own conversations"
  ON chat_conversations FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own conversations" ON chat_conversations;
CREATE POLICY "Users can create their own conversations"
  ON chat_conversations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own conversations" ON chat_conversations;
CREATE POLICY "Users can update their own conversations"
  ON chat_conversations FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view messages in their conversations" ON chat_messages;
CREATE POLICY "Users can view messages in their conversations"
  ON chat_messages FOR SELECT
  USING (conversation_id IN (
    SELECT id FROM chat_conversations WHERE user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Users can create messages in their conversations" ON chat_messages;
CREATE POLICY "Users can create messages in their conversations"
  ON chat_messages FOR INSERT
  WITH CHECK (conversation_id IN (
    SELECT id FROM chat_conversations WHERE user_id = auth.uid()
  ));

-- ================================================
-- 2. SKILL RECOMMENDATIONS
-- ================================================

-- Skill relationship graph (predefined)
CREATE TABLE IF NOT EXISTS skill_relationships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_skill TEXT NOT NULL,
  to_skill TEXT NOT NULL,
  relationship_type TEXT NOT NULL CHECK (relationship_type IN ('prerequisite', 'recommended_next', 'related', 'complementary')),
  strength INTEGER DEFAULT 5 CHECK (strength BETWEEN 1 AND 10),
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(from_skill, to_skill, relationship_type)
);

-- User-specific skill recommendations
CREATE TABLE IF NOT EXISTS skill_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  reason TEXT NOT NULL,
  confidence_score DECIMAL(3,2) CHECK (confidence_score BETWEEN 0 AND 1),
  based_on_skills TEXT[], -- Which completed skills led to this recommendation
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'dismissed', 'in_progress')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skill_recommendations_user ON skill_recommendations(user_id, status);
CREATE INDEX IF NOT EXISTS idx_skill_relationships_from ON skill_relationships(from_skill);

-- RLS for skill recommendations
ALTER TABLE skill_recommendations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own recommendations" ON skill_recommendations;
CREATE POLICY "Users can view their own recommendations"
  ON skill_recommendations FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own recommendations" ON skill_recommendations;
CREATE POLICY "Users can update their own recommendations"
  ON skill_recommendations FOR UPDATE
  USING (auth.uid() = user_id);

-- ================================================
-- 3. YOUTUBE / COURSE INTEGRATION
-- ================================================

-- Topic resources (videos, courses, articles)
CREATE TABLE IF NOT EXISTS topic_resources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_id UUID REFERENCES topics(id) ON DELETE CASCADE,
  skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('youtube', 'udemy', 'coursera', 'article', 'documentation', 'book', 'other')),
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  duration TEXT, -- e.g., "10:30" or "2h 30m"
  provider TEXT, -- "YouTube", "Udemy", etc.
  is_free BOOLEAN DEFAULT true,
  ai_suggested BOOLEAN DEFAULT false,
  rating DECIMAL(2,1) CHECK (rating BETWEEN 0 AND 5),
  metadata JSONB, -- Additional info like author, publish date, etc.
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Video/course progress tracking
CREATE TABLE IF NOT EXISTS resource_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_id UUID NOT NULL REFERENCES topic_resources(id) ON DELETE CASCADE,
  progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage BETWEEN 0 AND 100),
  progress_seconds INTEGER DEFAULT 0, -- For videos
  total_seconds INTEGER, -- For videos
  completed BOOLEAN DEFAULT false,
  notes TEXT,
  last_accessed_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  UNIQUE(user_id, resource_id)
);

CREATE INDEX IF NOT EXISTS idx_topic_resources_topic ON topic_resources(topic_id);
CREATE INDEX IF NOT EXISTS idx_topic_resources_skill ON topic_resources(skill_id);
CREATE INDEX IF NOT EXISTS idx_resource_progress_user ON resource_progress(user_id, completed);

-- RLS for resources
ALTER TABLE topic_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE resource_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view all topic resources" ON topic_resources;
CREATE POLICY "Users can view all topic resources"
  ON topic_resources FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can create resources for their topics" ON topic_resources;
CREATE POLICY "Users can create resources for their topics"
  ON topic_resources FOR INSERT
  WITH CHECK (
    auth.uid() = user_id OR
    topic_id IN (SELECT t.id FROM topics t JOIN skills s ON t.skill_id = s.id WHERE s.user_id = auth.uid()) OR
    skill_id IN (SELECT id FROM skills WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can view their own resource progress" ON resource_progress;
CREATE POLICY "Users can view their own resource progress"
  ON resource_progress FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage their own resource progress" ON resource_progress;
CREATE POLICY "Users can manage their own resource progress"
  ON resource_progress FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ================================================
-- 4. PROGRESS JOURNAL
-- ================================================

-- Daily journal entries
CREATE TABLE IF NOT EXISTS journal_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  mood TEXT CHECK (mood IN ('great', 'good', 'okay', 'struggling', 'need_break')),
  energy_level INTEGER CHECK (energy_level BETWEEN 1 AND 5),
  what_learned TEXT,
  challenges TEXT,
  wins TEXT,
  goals_tomorrow TEXT,
  reflection TEXT,
  study_time_minutes INTEGER DEFAULT 0,
  topics_covered TEXT[],
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, entry_date)
);

CREATE INDEX IF NOT EXISTS idx_journal_entries_user_date ON journal_entries(user_id, entry_date DESC);

-- RLS for journal
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own journal entries" ON journal_entries;
CREATE POLICY "Users can view their own journal entries"
  ON journal_entries FOR SELECT
  USING (auth.uid() = user_id OR is_public = true);

DROP POLICY IF EXISTS "Users can manage their own journal entries" ON journal_entries;
CREATE POLICY "Users can manage their own journal entries"
  ON journal_entries FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ================================================
-- 5. CALENDAR SYNC & EVENTS
-- ================================================

-- Calendar integration settings
CREATE TABLE IF NOT EXISTS calendar_integrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  provider TEXT NOT NULL CHECK (provider IN ('google', 'outlook', 'apple', 'ical')),
  access_token TEXT, -- Encrypted in production
  refresh_token TEXT, -- Encrypted in production
  calendar_id TEXT,
  sync_enabled BOOLEAN DEFAULT true,
  last_sync_at TIMESTAMPTZ,
  sync_settings JSONB DEFAULT '{"auto_create_events": true, "reminder_minutes": 15}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Synced calendar events
CREATE TABLE IF NOT EXISTS calendar_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
  topic_id UUID REFERENCES topics(id) ON DELETE CASCADE,
  learning_plan_id UUID REFERENCES learning_plans(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('study_session', 'review', 'quiz', 'break', 'milestone')),
  title TEXT NOT NULL,
  description TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  all_day BOOLEAN DEFAULT false,
  reminder_minutes INTEGER,
  external_event_id TEXT, -- ID from Google Calendar, etc.
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'rescheduled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_calendar_events_user_time ON calendar_events(user_id, start_time DESC);
CREATE INDEX IF NOT EXISTS idx_calendar_events_skill ON calendar_events(skill_id);

-- RLS for calendar
ALTER TABLE calendar_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their own calendar integrations" ON calendar_integrations;
CREATE POLICY "Users can manage their own calendar integrations"
  ON calendar_integrations FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage their own calendar events" ON calendar_events;
CREATE POLICY "Users can manage their own calendar events"
  ON calendar_events FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ================================================
-- 6. USER PROFILES & AVATARS
-- ================================================

-- Enhanced user profiles
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  full_name TEXT,
  display_name TEXT,
  bio TEXT,
  avatar_url TEXT,
  avatar_type TEXT DEFAULT 'default' CHECK (avatar_type IN ('default', 'uploaded', 'generated')),
  avatar_seed TEXT, -- For DiceBear API
  location TEXT,
  timezone TEXT DEFAULT 'UTC',
  preferred_language TEXT DEFAULT 'en',
  study_goal_hours_per_week INTEGER,
  learning_style TEXT[], -- ['visual', 'auditory', 'kinesthetic', 'reading']
  interests TEXT[],
  career_goals TEXT,
  is_public BOOLEAN DEFAULT false,
  social_links JSONB, -- GitHub, LinkedIn, etc.
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_user ON user_profiles(user_id);

-- RLS for profiles
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view public profiles" ON user_profiles;
CREATE POLICY "Users can view public profiles"
  ON user_profiles FOR SELECT
  USING (is_public = true OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage their own profile" ON user_profiles;
CREATE POLICY "Users can manage their own profile"
  ON user_profiles FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ================================================
-- 7. PORTFOLIO & EXPORT DATA
-- ================================================

-- Portfolio snapshots (for PDF export)
CREATE TABLE IF NOT EXISTS portfolio_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,
  total_hours DECIMAL(10,2),
  skills_completed INTEGER,
  topics_completed INTEGER,
  average_quiz_score DECIMAL(5,2),
  current_streak INTEGER,
  total_xp INTEGER,
  achievements_earned INTEGER,
  data JSONB NOT NULL, -- Full snapshot data
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_portfolio_snapshots_user ON portfolio_snapshots(user_id, snapshot_date DESC);

-- RLS for portfolio
ALTER TABLE portfolio_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own portfolio snapshots" ON portfolio_snapshots;
CREATE POLICY "Users can view their own portfolio snapshots"
  ON portfolio_snapshots FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own portfolio snapshots" ON portfolio_snapshots;
CREATE POLICY "Users can create their own portfolio snapshots"
  ON portfolio_snapshots FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ================================================
-- 8. AI USAGE TRACKING (for Gemini)
-- ================================================

CREATE TABLE IF NOT EXISTS ai_usage_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  feature TEXT NOT NULL, -- 'chat', 'summarize', 'quiz', 'recommendations'
  model TEXT DEFAULT 'gemini-pro',
  prompt_tokens INTEGER DEFAULT 0,
  completion_tokens INTEGER DEFAULT 0,
  total_tokens INTEGER DEFAULT 0,
  cost_usd DECIMAL(10,6) DEFAULT 0.00,
  response_time_ms INTEGER,
  cache_hit BOOLEAN DEFAULT false,
  error TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_log_user ON ai_usage_log(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_log_feature ON ai_usage_log(feature, created_at DESC);

-- ================================================
-- 9. SEED DATA: SKILL RELATIONSHIPS
-- ================================================

-- Insert common skill relationships
INSERT INTO skill_relationships (from_skill, to_skill, relationship_type, strength, reason) VALUES
  ('JavaScript', 'React', 'recommended_next', 9, 'React is the most popular JavaScript framework'),
  ('JavaScript', 'Node.js', 'recommended_next', 8, 'Backend development with JavaScript'),
  ('JavaScript', 'TypeScript', 'recommended_next', 9, 'Type-safe JavaScript'),
  ('React', 'Next.js', 'recommended_next', 9, 'Production-ready React framework'),
  ('React', 'React Native', 'related', 7, 'Mobile development with React'),
  ('HTML/CSS', 'JavaScript', 'prerequisite', 10, 'JavaScript requires HTML/CSS foundation'),
  ('Java', 'Spring Boot', 'recommended_next', 10, 'Enterprise Java development'),
  ('Java', 'Android Development', 'recommended_next', 8, 'Mobile app development'),
  ('Python', 'Django', 'recommended_next', 8, 'Web development with Python'),
  ('Python', 'Data Science', 'recommended_next', 9, 'Python is ideal for data science'),
  ('Python', 'Machine Learning', 'recommended_next', 9, 'AI and ML with Python'),
  ('SQL', 'PostgreSQL', 'recommended_next', 8, 'Advanced database skills'),
  ('Git', 'GitHub Actions', 'recommended_next', 7, 'CI/CD with Git'),
  ('Docker', 'Kubernetes', 'recommended_next', 9, 'Container orchestration'),
  ('REST API', 'GraphQL', 'complementary', 7, 'Modern API development'),
  ('Vue.js', 'Nuxt.js', 'recommended_next', 8, 'Full-stack Vue framework'),
  ('Angular', 'RxJS', 'complementary', 8, 'Reactive programming for Angular'),
  ('C++', 'Game Development', 'recommended_next', 8, 'Game engines use C++'),
  ('PHP', 'Laravel', 'recommended_next', 9, 'Modern PHP framework'),
  ('Ruby', 'Ruby on Rails', 'recommended_next', 10, 'Full-stack Ruby framework')
ON CONFLICT (from_skill, to_skill, relationship_type) DO NOTHING;

-- ================================================
-- 10. HELPER FUNCTIONS
-- ================================================

-- Function to get user's learning context for AI
-- Simplified version with no table joins to avoid column ambiguity
CREATE OR REPLACE FUNCTION get_user_learning_context(p_user_id UUID)
RETURNS JSONB AS $$
BEGIN
  RETURN jsonb_build_object(
    'skills', COALESCE(
      (
        SELECT jsonb_agg(jsonb_build_object(
          'title', title,
          'progress', COALESCE(
            (SELECT (COUNT(CASE WHEN completed = true THEN 1 END)::FLOAT / NULLIF(COUNT(*), 0) * 100)
             FROM topics WHERE skill_id = skills.id),
            0
          ),
          'hours_spent', COALESCE(
            (SELECT SUM(duration_minutes) / 60.0 FROM sessions WHERE skill_id = skills.id),
            0
          )
        ))
        FROM skills
        WHERE user_id = p_user_id
        ORDER BY created_at DESC
        LIMIT 5
      ),
      '[]'::jsonb
    ),
    'recent_topics', COALESCE(
      (
        SELECT jsonb_agg(title)
        FROM (
          SELECT title
          FROM topics
          WHERE skill_id IN (SELECT id FROM skills WHERE user_id = p_user_id)
          AND updated_at > NOW() - INTERVAL '7 days'
          ORDER BY updated_at DESC
          LIMIT 10
        ) t
      ),
      '[]'::jsonb
    ),
    'recent_notes', COALESCE(
      (
        SELECT jsonb_agg(jsonb_build_object('title', title, 'body', LEFT(body, 500)))
        FROM (
          SELECT title, body
          FROM notes
          WHERE user_id = p_user_id
          AND created_at > NOW() - INTERVAL '7 days'
          ORDER BY created_at DESC
          LIMIT 5
        ) n
      ),
      '[]'::jsonb
    ),
    'weak_areas', COALESCE(
      (
        SELECT jsonb_agg(DISTINCT title)
        FROM (
          SELECT title
          FROM topics
          WHERE skill_id IN (SELECT id FROM skills WHERE user_id = p_user_id)
          AND completed = false
          ORDER BY updated_at DESC
          LIMIT 5
        ) wa
      ),
      '[]'::jsonb
    )
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'skills', '[]'::jsonb,
      'recent_topics', '[]'::jsonb,
      'recent_notes', '[]'::jsonb,
      'weak_areas', '[]'::jsonb
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ================================================
-- INDEXES FOR PERFORMANCE
-- ================================================

CREATE INDEX IF NOT EXISTS idx_skills_user_created ON skills(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_topics_skill_updated ON topics(skill_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_skill_date ON sessions(skill_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_notes_user_created ON notes(user_id, created_at DESC);

-- ================================================
-- TRIGGERS FOR UPDATED_AT
-- ================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to relevant tables
CREATE TRIGGER update_chat_conversations_updated_at
  BEFORE UPDATE ON chat_conversations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_skill_recommendations_updated_at
  BEFORE UPDATE ON skill_recommendations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_journal_entries_updated_at
  BEFORE UPDATE ON journal_entries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_calendar_events_updated_at
  BEFORE UPDATE ON calendar_events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ================================================
-- MIGRATION COMPLETE
-- ================================================

-- Log migration completion
DO $$
BEGIN
  RAISE NOTICE 'Stage 4 migration completed successfully!';
  RAISE NOTICE 'Created tables for: Chat, Recommendations, Resources, Journal, Calendar, Profiles, Portfolio';
  RAISE NOTICE 'Inserted % skill relationships', (SELECT COUNT(*) FROM skill_relationships);
END $$;

