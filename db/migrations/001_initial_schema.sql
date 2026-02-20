-- Stage-1 Study Tracker Database Migrations
-- Run this SQL in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- skills table
CREATE TABLE IF NOT EXISTS skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  created_at timestamptz DEFAULT now()
);

-- Add index for user_id lookups
CREATE INDEX IF NOT EXISTS idx_skills_user_id ON skills(user_id);

-- roadmaps table
CREATE TABLE IF NOT EXISTS roadmaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  skill_id uuid REFERENCES skills(id) ON DELETE CASCADE,
  title text,
  created_at timestamptz DEFAULT now()
);

-- Add index for skill_id lookups
CREATE INDEX IF NOT EXISTS idx_roadmaps_skill_id ON roadmaps(skill_id);

-- topics table (hierarchical)
CREATE TABLE IF NOT EXISTS topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id uuid REFERENCES roadmaps(id) ON DELETE CASCADE,
  parent_topic_id uuid REFERENCES topics(id),
  title text NOT NULL,
  est_minutes int DEFAULT 0,
  order_index int DEFAULT 0,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Add indexes for topics
CREATE INDEX IF NOT EXISTS idx_topics_roadmap_id ON topics(roadmap_id);
CREATE INDEX IF NOT EXISTS idx_topics_parent_topic_id ON topics(parent_topic_id);

-- sessions table (manual logs)
CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  skill_id uuid NOT NULL,
  topic_id uuid,
  date date NOT NULL,
  duration_minutes int NOT NULL,
  note text,
  mapped_slot_id uuid,
  created_at timestamptz DEFAULT now()
);

-- Add indexes for sessions
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_skill_id ON sessions(skill_id);
CREATE INDEX IF NOT EXISTS idx_sessions_date ON sessions(date);

-- timetables table
CREATE TABLE IF NOT EXISTS timetables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  skill_id uuid,
  title text DEFAULT 'My Weekly Timetable',
  timezone text DEFAULT 'Asia/Kolkata',
  created_at timestamptz DEFAULT now()
);

-- Add index for user_id lookups
CREATE INDEX IF NOT EXISTS idx_timetables_user_id ON timetables(user_id);

-- slots table (weekly repeating)
CREATE TABLE IF NOT EXISTS slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timetable_id uuid REFERENCES timetables(id) ON DELETE CASCADE,
  weekday int NOT NULL,  -- 0..6 (0 = Sunday)
  start_time time NOT NULL,
  end_time time NOT NULL,
  default_duration_minutes int,
  topic_id uuid,
  label text,
  created_at timestamptz DEFAULT now()
);

-- Add index for timetable_id lookups
CREATE INDEX IF NOT EXISTS idx_slots_timetable_id ON slots(timetable_id);

-- slot_instances table (optional, for history)
CREATE TABLE IF NOT EXISTS slot_instances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_id uuid REFERENCES slots(id) ON DELETE CASCADE,
  date date NOT NULL,
  status text DEFAULT 'pending', -- pending|done|missed
  mapped_session_id uuid,
  created_at timestamptz DEFAULT now(),
  UNIQUE(slot_id, date)
);

-- Add index for slot_id and date lookups
CREATE INDEX IF NOT EXISTS idx_slot_instances_slot_id ON slot_instances(slot_id);
CREATE INDEX IF NOT EXISTS idx_slot_instances_date ON slot_instances(date);

-- Row Level Security (RLS) policies
-- Note: Ensure auth.uid() is available in your Supabase setup

-- Skills RLS
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own skills"
  ON skills FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own skills"
  ON skills FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own skills"
  ON skills FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own skills"
  ON skills FOR DELETE
  USING (auth.uid() = user_id);

-- Sessions RLS
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own sessions"
  ON sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own sessions"
  ON sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions"
  ON sessions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions"
  ON sessions FOR DELETE
  USING (auth.uid() = user_id);

-- Timetables RLS
ALTER TABLE timetables ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own timetables"
  ON timetables FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own timetables"
  ON timetables FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own timetables"
  ON timetables FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own timetables"
  ON timetables FOR DELETE
  USING (auth.uid() = user_id);

-- Note: Roadmaps, topics, slots, and slot_instances inherit ownership through foreign keys
-- You may want to add RLS for these as well if using Supabase client directly from frontend

COMMENT ON TABLE skills IS 'Top-level skills users are learning';
COMMENT ON TABLE roadmaps IS 'Roadmaps for organizing topics within a skill';
COMMENT ON TABLE topics IS 'Topics and subtopics in a roadmap (hierarchical)';
COMMENT ON TABLE sessions IS 'Manual time logs for study sessions';
COMMENT ON TABLE timetables IS 'User timetables for planning weekly study slots';
COMMENT ON TABLE slots IS 'Recurring weekly time slots';
COMMENT ON TABLE slot_instances IS 'Instances of slots for specific dates with status tracking';


