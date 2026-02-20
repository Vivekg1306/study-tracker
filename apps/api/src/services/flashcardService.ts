import { supabase } from '../lib/supabase.js';
import * as aiService from './aiService.js';

interface CreateFlashcardInput {
  noteId?: string;
  skillId?: string;
  topicId?: string;
  question: string;
  answer: string;
}

interface ReviewFlashcardInput {
  flashcardId: string;
  quality: number; // 0-5 (0 = complete blackout, 5 = perfect recall)
  timeSpentSeconds?: number;
}

// ========================================
// CREATE FLASHCARD
// ========================================

export async function createFlashcard(
  userId: string,
  input: CreateFlashcardInput
): Promise<any> {
  const { data, error } = await supabase
    .from('flashcards')
    .insert([
      {
        user_id: userId,
        note_id: input.noteId,
        skill_id: input.skillId,
        topic_id: input.topicId,
        question: input.question,
        answer: input.answer,
        next_review: new Date().toISOString(), // Available immediately
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ========================================
// GENERATE FLASHCARDS FROM NOTE
// ========================================

export async function generateFlashcardsFromNote(
  userId: string,
  noteId: string,
  count: number = 5
): Promise<any[]> {
  // Get the note
  const { data: note, error: noteError } = await supabase
    .from('notes')
    .select('*')
    .eq('id', noteId)
    .eq('user_id', userId)
    .single();

  if (noteError || !note) throw new Error('Note not found');

  // Generate flashcards using AI
  const flashcardsData = await aiService.generateFlashcards(
    userId,
    noteId,
    note.body || '',
    count
  );

  // Save to database
  const records = flashcardsData.map((fc) => ({
    user_id: userId,
    note_id: noteId,
    skill_id: note.skill_id,
    topic_id: note.topic_id,
    question: fc.question,
    answer: fc.answer,
    next_review: new Date().toISOString(),
  }));

  const { data, error } = await supabase.from('flashcards').insert(records).select();

  if (error) throw error;

  return data || [];
}

// ========================================
// GET DUE FLASHCARDS
// ========================================

export async function getDueFlashcards(
  userId: string,
  limit: number = 20
): Promise<any[]> {
  const { data, error } = await supabase
    .from('flashcards')
    .select(`
      *,
      notes (title),
      skills (title),
      topics (title)
    `)
    .eq('user_id', userId)
    .lte('next_review', new Date().toISOString())
    .order('next_review', { ascending: true })
    .limit(limit);

  if (error) throw error;
  return data || [];
}

// ========================================
// GET FLASHCARDS BY NOTE/SKILL/TOPIC
// ========================================

export async function getFlashcards(
  userId: string,
  filters: {
    noteId?: string;
    skillId?: string;
    topicId?: string;
    dueOnly?: boolean;
  }
): Promise<any[]> {
  let query = supabase
    .from('flashcards')
    .select(`
      *,
      notes (title),
      skills (title),
      topics (title)
    `)
    .eq('user_id', userId);

  if (filters.noteId) {
    query = query.eq('note_id', filters.noteId);
  }

  if (filters.skillId) {
    query = query.eq('skill_id', filters.skillId);
  }

  if (filters.topicId) {
    query = query.eq('topic_id', filters.topicId);
  }

  if (filters.dueOnly) {
    query = query.lte('next_review', new Date().toISOString());
  }

  const { data, error } = await query.order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// ========================================
// REVIEW FLASHCARD (Spaced Repetition)
// ========================================

export async function reviewFlashcard(
  userId: string,
  input: ReviewFlashcardInput
): Promise<any> {
  // Get current flashcard
  const { data: flashcard, error: fetchError } = await supabase
    .from('flashcards')
    .select('*')
    .eq('id', input.flashcardId)
    .eq('user_id', userId)
    .single();

  if (fetchError || !flashcard) throw new Error('Flashcard not found');

  // Calculate new values using SM-2 algorithm
  const result = calculateSpacedRepetition(flashcard, input.quality);

  // Update flashcard
  const { data: updated, error: updateError } = await supabase
    .from('flashcards')
    .update({
      ease_factor: result.easeFactor,
      repetitions: result.repetitions,
      interval_days: result.intervalDays,
      last_reviewed: new Date().toISOString(),
      next_review: result.nextReview,
      total_reviews: flashcard.total_reviews + 1,
      correct_reviews: flashcard.correct_reviews + (input.quality >= 3 ? 1 : 0),
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.flashcardId)
    .select()
    .single();

  if (updateError) throw updateError;

  // Log the review
  await supabase.from('flashcard_reviews').insert([
    {
      flashcard_id: input.flashcardId,
      user_id: userId,
      quality: input.quality,
      time_spent_seconds: input.timeSpentSeconds,
    },
  ]);

  return updated;
}

// ========================================
// SM-2 SPACED REPETITION ALGORITHM
// ========================================

function calculateSpacedRepetition(
  flashcard: any,
  quality: number
): {
  easeFactor: number;
  repetitions: number;
  intervalDays: number;
  nextReview: string;
} {
  let easeFactor = flashcard.ease_factor || 2.5;
  let repetitions = flashcard.repetitions || 0;
  let intervalDays = flashcard.interval_days || 1;

  // Update ease factor
  easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

  // Ensure ease factor doesn't go below 1.3
  if (easeFactor < 1.3) {
    easeFactor = 1.3;
  }

  // Update repetitions and interval
  if (quality < 3) {
    // Incorrect response - reset
    repetitions = 0;
    intervalDays = 1;
  } else {
    // Correct response
    repetitions += 1;

    if (repetitions === 1) {
      intervalDays = 1;
    } else if (repetitions === 2) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }
  }

  // Calculate next review date
  const nextReview = new Date();
  nextReview.setDate(nextReview.getDate() + intervalDays);

  return {
    easeFactor: Number(easeFactor.toFixed(2)),
    repetitions,
    intervalDays,
    nextReview: nextReview.toISOString(),
  };
}

// ========================================
// GET FLASHCARD STATISTICS
// ========================================

export async function getFlashcardStats(userId: string): Promise<any> {
  // Total flashcards
  const { count: total } = await supabase
    .from('flashcards')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId);

  // Due flashcards
  const { count: due } = await supabase
    .from('flashcards')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .lte('next_review', new Date().toISOString());

  // Mastered (repetitions >= 5 and ease_factor >= 2.5)
  const { count: mastered } = await supabase
    .from('flashcards')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('repetitions', 5)
    .gte('ease_factor', 2.5);

  // Recent reviews (last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const { data: recentReviews } = await supabase
    .from('flashcard_reviews')
    .select('quality, reviewed_at')
    .eq('user_id', userId)
    .gte('reviewed_at', sevenDaysAgo.toISOString());

  const totalReviews = recentReviews?.length || 0;
  const correctReviews = recentReviews?.filter((r) => r.quality >= 3).length || 0;
  const accuracy = totalReviews > 0 ? (correctReviews / totalReviews) * 100 : 0;

  return {
    total: total || 0,
    due: due || 0,
    mastered: mastered || 0,
    learning: (total || 0) - (mastered || 0),
    weeklyReviews: totalReviews,
    weeklyAccuracy: accuracy,
  };
}

// ========================================
// DELETE FLASHCARD
// ========================================

export async function deleteFlashcard(userId: string, flashcardId: string): Promise<void> {
  const { error } = await supabase
    .from('flashcards')
    .delete()
    .eq('id', flashcardId)
    .eq('user_id', userId);

  if (error) throw error;
}

// ========================================
// UPDATE FLASHCARD
// ========================================

export async function updateFlashcard(
  userId: string,
  flashcardId: string,
  updates: {
    question?: string;
    answer?: string;
  }
): Promise<any> {
  const { data, error } = await supabase
    .from('flashcards')
    .update(updates)
    .eq('id', flashcardId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

