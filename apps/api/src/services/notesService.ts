import { supabase } from '../lib/supabase.js';

export interface Note {
  id: string;
  user_id: string;
  skill_id?: string;
  topic_id?: string;
  title?: string;
  body?: string;
  tags: string[];
  is_favorite: boolean;
  is_private: boolean;
  created_at: string;
  updated_at: string;
}

export interface NoteAttachment {
  id: string;
  note_id: string;
  filename: string;
  url: string;
  content_type?: string;
  size_bytes?: number;
  created_at: string;
}

export interface CreateNoteInput {
  skillId?: string;
  topicId?: string;
  title?: string;
  body?: string;
  tags?: string[];
  is_favorite?: boolean;
}

export interface UpdateNoteInput {
  title?: string;
  body?: string;
  tags?: string[];
  is_favorite?: boolean;
}

export interface NotesQueryParams {
  skillId?: string;
  topicId?: string;
  q?: string; // search query
  tags?: string[];
  limit?: number;
  offset?: number;
  sortBy?: 'created_at' | 'updated_at' | 'title';
  sortOrder?: 'asc' | 'desc';
}

/**
 * Create a new note
 */
export async function createNote(
  userId: string,
  input: CreateNoteInput
): Promise<Note> {
  const { data, error } = await supabase
    .from('notes')
    .insert([
      {
        user_id: userId,
        skill_id: input.skillId,
        topic_id: input.topicId,
        title: input.title,
        body: input.body,
        tags: input.tags || [],
        is_favorite: input.is_favorite || false,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Get notes with optional filters and search
 */
export async function getNotes(
  userId: string,
  params: NotesQueryParams
): Promise<{ notes: Note[]; total: number }> {
  let query = supabase
    .from('notes')
    .select('*', { count: 'exact' })
    .eq('user_id', userId);

  // Apply filters
  if (params.skillId) {
    query = query.eq('skill_id', params.skillId);
  }

  if (params.topicId) {
    query = query.eq('topic_id', params.topicId);
  }

  if (params.tags && params.tags.length > 0) {
    query = query.contains('tags', params.tags);
  }

  // Full-text search
  if (params.q) {
    // Use Postgres full-text search on document column
    query = query.textSearch('document', params.q, {
      type: 'websearch',
      config: 'english',
    });
  }

  // Sorting
  const sortBy = params.sortBy || 'created_at';
  const sortOrder = params.sortOrder || 'desc';
  query = query.order(sortBy, { ascending: sortOrder === 'asc' });

  // Pagination
  const limit = params.limit || 20;
  const offset = params.offset || 0;
  query = query.range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) throw error;

  return {
    notes: data || [],
    total: count || 0,
  };
}

/**
 * Get a single note by ID
 */
export async function getNoteById(userId: string, noteId: string): Promise<Note> {
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .eq('id', noteId)
    .eq('user_id', userId)
    .single();

  if (error) throw error;
  if (!data) throw new Error('Note not found');

  return data;
}

/**
 * Update a note
 */
export async function updateNote(
  userId: string,
  noteId: string,
  input: UpdateNoteInput
): Promise<Note> {
  const { data, error } = await supabase
    .from('notes')
    .update({
      title: input.title,
      body: input.body,
      tags: input.tags,
      is_favorite: input.is_favorite,
      updated_at: new Date().toISOString(),
    })
    .eq('id', noteId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  if (!data) throw new Error('Note not found or unauthorized');

  return data;
}

/**
 * Delete a note
 */
export async function deleteNote(userId: string, noteId: string): Promise<void> {
  const { error } = await supabase
    .from('notes')
    .delete()
    .eq('id', noteId)
    .eq('user_id', userId);

  if (error) throw error;
}

/**
 * Get attachments for a note
 */
export async function getNoteAttachments(
  userId: string,
  noteId: string
): Promise<NoteAttachment[]> {
  // First verify user owns the note
  await getNoteById(userId, noteId);

  const { data, error } = await supabase
    .from('note_attachments')
    .select('*')
    .eq('note_id', noteId);

  if (error) throw error;
  return data || [];
}

/**
 * Create an attachment record
 */
export async function createAttachment(
  userId: string,
  noteId: string,
  filename: string,
  url: string,
  contentType?: string,
  sizeBytes?: number
): Promise<NoteAttachment> {
  // Verify user owns the note
  await getNoteById(userId, noteId);

  const { data, error } = await supabase
    .from('note_attachments')
    .insert([
      {
        note_id: noteId,
        filename,
        url,
        content_type: contentType,
        size_bytes: sizeBytes,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Delete an attachment
 */
export async function deleteAttachment(
  userId: string,
  noteId: string,
  attachmentId: string
): Promise<void> {
  // Verify user owns the note
  await getNoteById(userId, noteId);

  const { error } = await supabase
    .from('note_attachments')
    .delete()
    .eq('id', attachmentId)
    .eq('note_id', noteId);

  if (error) throw error;
}

/**
 * Link note to session
 */
export async function linkNoteToSession(
  userId: string,
  noteId: string,
  sessionId: string
): Promise<void> {
  // Verify user owns the note
  await getNoteById(userId, noteId);

  // Verify user owns the session
  const { data: session, error: sessionError } = await supabase
    .from('sessions')
    .select('id')
    .eq('id', sessionId)
    .eq('user_id', userId)
    .single();

  if (sessionError || !session) {
    throw new Error('Session not found or unauthorized');
  }

  // Create link
  const { error } = await supabase.from('note_links').insert([
    {
      note_id: noteId,
      session_id: sessionId,
    },
  ]);

  if (error) throw error;
}

/**
 * Link note to quiz attempt
 */
export async function linkNoteToQuizAttempt(
  userId: string,
  noteId: string,
  quizAttemptId: string
): Promise<void> {
  // Verify user owns the note
  await getNoteById(userId, noteId);

  // Verify user owns the quiz attempt
  const { data: attempt, error: attemptError } = await supabase
    .from('quiz_attempts')
    .select('id')
    .eq('id', quizAttemptId)
    .eq('user_id', userId)
    .single();

  if (attemptError || !attempt) {
    throw new Error('Quiz attempt not found or unauthorized');
  }

  // Create link
  const { error } = await supabase.from('note_links').insert([
    {
      note_id: noteId,
      quiz_attempt_id: quizAttemptId,
    },
  ]);

  if (error) throw error;
}

/**
 * Get links for a note
 */
export async function getNoteLinks(userId: string, noteId: string) {
  // Verify user owns the note
  await getNoteById(userId, noteId);

  const { data, error } = await supabase
    .from('note_links')
    .select(
      `
      id,
      created_at,
      session_id,
      quiz_attempt_id,
      sessions (
        id,
        date,
        duration_minutes,
        note
      ),
      quiz_attempts (
        id,
        score,
        total_questions,
        created_at
      )
    `
    )
    .eq('note_id', noteId);

  if (error) throw error;
  return data || [];
}

/**
 * Export notes as markdown
 */
export async function exportNotesAsMarkdown(
  userId: string,
  params: NotesQueryParams
): Promise<string> {
  const { notes } = await getNotes(userId, { ...params, limit: 1000 });

  let markdown = '# My Study Notes\n\n';
  markdown += `Generated on: ${new Date().toLocaleString()}\n\n`;
  markdown += `Total notes: ${notes.length}\n\n`;
  markdown += '---\n\n';

  notes.forEach((note, index) => {
    markdown += `## ${index + 1}. ${note.title || 'Untitled'}\n\n`;
    markdown += `**Created**: ${new Date(note.created_at).toLocaleDateString()}\n`;
    markdown += `**Updated**: ${new Date(note.updated_at).toLocaleDateString()}\n`;
    
    if (note.tags && note.tags.length > 0) {
      markdown += `**Tags**: ${note.tags.join(', ')}\n`;
    }
    
    markdown += '\n';
    markdown += note.body || '*(No content)*';
    markdown += '\n\n---\n\n';
  });

  return markdown;
}

