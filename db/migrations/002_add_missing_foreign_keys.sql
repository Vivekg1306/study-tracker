-- Add missing foreign key constraints
-- Run this in Supabase SQL Editor after running 001_initial_schema.sql

-- Add foreign key for sessions.topic_id
ALTER TABLE sessions
ADD CONSTRAINT fk_sessions_topic
FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE SET NULL;

-- Add foreign key for sessions.skill_id  
ALTER TABLE sessions
ADD CONSTRAINT fk_sessions_skill
FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE;

-- Add foreign key for sessions.mapped_slot_id
ALTER TABLE sessions
ADD CONSTRAINT fk_sessions_slot
FOREIGN KEY (mapped_slot_id) REFERENCES slots(id) ON DELETE SET NULL;

-- Add foreign key for slots.topic_id
ALTER TABLE slots
ADD CONSTRAINT fk_slots_topic
FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE SET NULL;

-- Add foreign key for slot_instances.mapped_session_id
ALTER TABLE slot_instances
ADD CONSTRAINT fk_slot_instances_session
FOREIGN KEY (mapped_session_id) REFERENCES sessions(id) ON DELETE SET NULL;

-- Add foreign key for timetables.skill_id
ALTER TABLE timetables
ADD CONSTRAINT fk_timetables_skill
FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE SET NULL;

COMMENT ON CONSTRAINT fk_sessions_topic ON sessions IS 'Links session to optional topic';
COMMENT ON CONSTRAINT fk_sessions_skill ON sessions IS 'Links session to skill';
COMMENT ON CONSTRAINT fk_slots_topic ON slots IS 'Links slot to optional default topic';
COMMENT ON CONSTRAINT fk_timetables_skill ON timetables IS 'Links timetable to optional skill';

