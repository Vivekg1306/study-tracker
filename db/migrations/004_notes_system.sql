-- Stage 2: Notes System Migration
-- Run this SQL in Supabase SQL Editor

-- ========================================
-- 1. NOTES TABLE
-- ========================================
CREATE TABLE IF NOT EXISTS notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  skill_id uuid REFERENCES skills(id) ON DELETE CASCADE,
  topic_id uuid REFERENCES topics(id) ON DELETE CASCADE,
  title text,
  body text,
  tags text[] DEFAULT ARRAY[]::text[],
  is_favorite boolean DEFAULT false,
  is_private boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  document tsvector  -- For full-text search
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes(user_id);
CREATE INDEX IF NOT EXISTS idx_notes_skill_id ON notes(skill_id);
CREATE INDEX IF NOT EXISTS idx_notes_topic_id ON notes(topic_id);
CREATE INDEX IF NOT EXISTS idx_notes_created_at ON notes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notes_is_favorite ON notes(is_favorite) WHERE is_favorite = true;

-- Full-text search index
CREATE INDEX IF NOT EXISTS notes_document_idx ON notes USING GIN(document);

-- Trigger function to update tsvector on insert/update
CREATE OR REPLACE FUNCTION notes_tsv_trigger() RETURNS trigger AS $$
BEGIN
  NEW.document := to_tsvector('english', coalesce(NEW.title,'') || ' ' || coalesce(NEW.body,''));
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

-- Trigger to auto-update document column
DROP TRIGGER IF EXISTS tsvectorupdate ON notes;
CREATE TRIGGER tsvectorupdate 
  BEFORE INSERT OR UPDATE ON notes
  FOR EACH ROW 
  EXECUTE FUNCTION notes_tsv_trigger();

-- Trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION update_notes_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS notes_updated_at ON notes;
CREATE TRIGGER notes_updated_at
  BEFORE UPDATE ON notes
  FOR EACH ROW
  EXECUTE FUNCTION update_notes_updated_at();

-- ========================================
-- 2. NOTE ATTACHMENTS TABLE
-- ========================================
CREATE TABLE IF NOT EXISTS note_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id uuid REFERENCES notes(id) ON DELETE CASCADE,
  filename text NOT NULL,
  url text NOT NULL,
  content_type text,
  size_bytes int,
  created_at timestamptz DEFAULT now()
);

-- Add index for note_id lookups
CREATE INDEX IF NOT EXISTS idx_note_attachments_note_id ON note_attachments(note_id);

-- ========================================
-- 3. NOTE LINKS TABLE (Sessions/Quizzes)
-- ========================================
CREATE TABLE IF NOT EXISTS note_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id uuid REFERENCES notes(id) ON DELETE CASCADE,
  session_id uuid REFERENCES sessions(id) ON DELETE CASCADE,
  quiz_attempt_id uuid REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  -- Ensure at least one link type is set
  CHECK (
    (session_id IS NOT NULL AND quiz_attempt_id IS NULL) OR
    (session_id IS NULL AND quiz_attempt_id IS NOT NULL)
  )
);

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_note_links_note_id ON note_links(note_id);
CREATE INDEX IF NOT EXISTS idx_note_links_session_id ON note_links(session_id);
CREATE INDEX IF NOT EXISTS idx_note_links_quiz_attempt_id ON note_links(quiz_attempt_id);

-- ========================================
-- 4. RLS (Row Level Security) POLICIES
-- ========================================

-- Enable RLS on all tables
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE note_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE note_links ENABLE ROW LEVEL SECURITY;

-- Notes: Users can only see their own notes
CREATE POLICY "Users can view their own notes"
  ON notes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own notes"
  ON notes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own notes"
  ON notes FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own notes"
  ON notes FOR DELETE
  USING (auth.uid() = user_id);

-- Note Attachments: Users can only access attachments of their own notes
CREATE POLICY "Users can view attachments of their own notes"
  ON note_attachments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM notes
      WHERE notes.id = note_attachments.note_id
      AND notes.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert attachments to their own notes"
  ON note_attachments FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM notes
      WHERE notes.id = note_attachments.note_id
      AND notes.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete attachments from their own notes"
  ON note_attachments FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM notes
      WHERE notes.id = note_attachments.note_id
      AND notes.user_id = auth.uid()
    )
  );

-- Note Links: Users can only access links of their own notes
CREATE POLICY "Users can view links of their own notes"
  ON note_links FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM notes
      WHERE notes.id = note_links.note_id
      AND notes.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create links for their own notes"
  ON note_links FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM notes
      WHERE notes.id = note_links.note_id
      AND notes.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete links from their own notes"
  ON note_links FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM notes
      WHERE notes.id = note_links.note_id
      AND notes.user_id = auth.uid()
    )
  );

-- ========================================
-- 5. HELPER VIEWS (Optional but useful)
-- ========================================

-- View: Notes with attachment count
CREATE OR REPLACE VIEW notes_with_stats AS
SELECT 
  n.*,
  COUNT(DISTINCT na.id) as attachment_count,
  COUNT(DISTINCT nl.id) as link_count
FROM notes n
LEFT JOIN note_attachments na ON n.id = na.note_id
LEFT JOIN note_links nl ON n.id = nl.note_id
GROUP BY n.id;

-- ========================================
-- 6. SAMPLE DATA (Optional - for testing)
-- ========================================

-- Uncomment below to add sample notes
/*
INSERT INTO notes (user_id, skill_id, title, body, tags, is_favorite) VALUES
  (auth.uid(), 
   (SELECT id FROM skills WHERE user_id = auth.uid() LIMIT 1),
   'Getting Started with Arrays',
   '## Arrays in JavaScript\n\n- Arrays are zero-indexed\n- Use `push()` to add elements\n- Use `pop()` to remove last element\n\n```javascript\nconst arr = [1, 2, 3];\narr.push(4); // [1, 2, 3, 4]\n```',
   ARRAY['javascript', 'arrays', 'basics'],
   false
  );
*/

-- ========================================
-- MIGRATION COMPLETE
-- ========================================

-- Verify tables created
SELECT 'Notes system tables created successfully!' as status;
SELECT COUNT(*) as notes_count FROM notes;
SELECT COUNT(*) as attachments_count FROM note_attachments;
SELECT COUNT(*) as links_count FROM note_links;

