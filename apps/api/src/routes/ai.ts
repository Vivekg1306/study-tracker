import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import * as aiService from '../services/aiService.js';
import * as recommendationService from '../services/recommendationService.js';

export const aiRouter = Router();

// Validation schemas
const summarizeNoteSchema = z.object({
  noteId: z.string().uuid(),
});

const generateFlashcardsSchema = z.object({
  noteId: z.string().uuid(),
  count: z.number().int().min(1).max(20).optional().default(5),
});

const generateAdaptiveQuizSchema = z.object({
  topicTitle: z.string(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional().default('medium'),
  count: z.number().int().min(1).max(20).optional().default(5),
});

// POST /api/ai/notes/:id/summarize
aiRouter.post(
  '/notes/:id/summarize',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Get the note
      const { data: note, error: noteError } = await (await import('../lib/supabase.js')).supabase
        .from('notes')
        .select('*')
        .eq('id', req.params.id)
        .eq('user_id', req.userId!)
        .single();

      if (noteError || !note) {
        res.status(404).json({ error: 'Note not found' });
        return;
      }

      if (!note.body) {
        res.status(400).json({ error: 'Note has no content to summarize' });
        return;
      }

      const summary = await aiService.summarizeNote(req.userId!, req.params.id, note.body);

      res.json(summary);
    } catch (error: any) {
      console.error('Summarize error:', error);
      res.status(500).json({ error: 'Failed to summarize note', details: error.message });
    }
  }
);

// POST /api/ai/notes/:id/flashcards
aiRouter.post(
  '/notes/:id/flashcards',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { count = 5 } = req.body;

      // Get the note
      const { data: note, error: noteError } = await (await import('../lib/supabase.js')).supabase
        .from('notes')
        .select('*')
        .eq('id', req.params.id)
        .eq('user_id', req.userId!)
        .single();

      if (noteError || !note) {
        res.status(404).json({ error: 'Note not found' });
        return;
      }

      if (!note.body) {
        res.status(400).json({ error: 'Note has no content' });
        return;
      }

      const flashcards = await aiService.generateFlashcards(
        req.userId!,
        req.params.id,
        note.body,
        count
      );

      // Save flashcards to database
      const records = flashcards.map((fc: any) => ({
        user_id: req.userId,
        note_id: req.params.id,
        skill_id: note.skill_id,
        topic_id: note.topic_id,
        question: fc.question,
        answer: fc.answer,
        next_review: new Date().toISOString(),
      }));

      const { data: savedFlashcards, error: saveError } = await (await import('../lib/supabase.js')).supabase
        .from('flashcards')
        .insert(records)
        .select();

      if (saveError) {
        console.error('Save flashcards error:', saveError);
        res.status(500).json({ error: 'Failed to save flashcards' });
        return;
      }

      res.json({ flashcards: savedFlashcards });
    } catch (error: any) {
      console.error('Generate flashcards error:', error);
      res.status(500).json({ error: 'Failed to generate flashcards', details: error.message });
    }
  }
);

// POST /api/ai/quiz/adaptive
aiRouter.post(
  '/quiz/adaptive',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { topicTitle, difficulty = 'medium', count = 5 } = req.body;

      if (!topicTitle) {
        res.status(400).json({ error: 'topicTitle is required' });
        return;
      }

      const questions = await aiService.generateAdaptiveQuiz(
        req.userId!,
        topicTitle,
        difficulty,
        count
      );

      res.json({ questions });
    } catch (error: any) {
      console.error('Generate adaptive quiz error:', error);
      res.status(500).json({ error: 'Failed to generate quiz', details: error.message });
    }
  }
);

// GET /api/ai/suggestions
aiRouter.get(
  '/suggestions',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const suggestions = await recommendationService.getStudySuggestions(req.userId!);

      // Save suggestions to database for tracking
      if (suggestions.length > 0) {
        await recommendationService.saveSuggestions(req.userId!, suggestions);
      }

      res.json({ suggestions });
    } catch (error: any) {
      console.error('Get suggestions error:', error);
      res.status(500).json({ error: 'Failed to get suggestions', details: error.message });
    }
  }
);

// POST /api/ai/suggestions/:id/act
aiRouter.post(
  '/suggestions/:id/act',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      await recommendationService.markSuggestionActedOn(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      console.error('Mark suggestion acted error:', error);
      res.status(500).json({ error: 'Failed to mark suggestion', details: error.message });
    }
  }
);

// POST /api/ai/suggestions/:id/dismiss
aiRouter.post(
  '/suggestions/:id/dismiss',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      await recommendationService.dismissSuggestion(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      console.error('Dismiss suggestion error:', error);
      res.status(500).json({ error: 'Failed to dismiss suggestion', details: error.message });
    }
  }
);

