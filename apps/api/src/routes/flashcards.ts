import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import * as flashcardService from '../services/flashcardService.js';

export const flashcardsRouter = Router();

// Validation schemas
const createFlashcardSchema = z.object({
  noteId: z.string().uuid().optional(),
  skillId: z.string().uuid().optional(),
  topicId: z.string().uuid().optional(),
  question: z.string().min(1),
  answer: z.string().min(1),
});

const reviewFlashcardSchema = z.object({
  quality: z.number().int().min(0).max(5),
  timeSpentSeconds: z.number().int().min(0).optional(),
});

const updateFlashcardSchema = z.object({
  question: z.string().min(1).optional(),
  answer: z.string().min(1).optional(),
});

// GET /api/flashcards
flashcardsRouter.get(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const filters = {
        noteId: req.query.noteId as string | undefined,
        skillId: req.query.skillId as string | undefined,
        topicId: req.query.topicId as string | undefined,
        dueOnly: req.query.dueOnly === 'true',
      };

      const flashcards = await flashcardService.getFlashcards(req.userId!, filters);

      res.json({ flashcards });
    } catch (error: any) {
      console.error('Get flashcards error:', error);
      res.status(500).json({ error: 'Failed to get flashcards', details: error.message });
    }
  }
);

// GET /api/flashcards/due
flashcardsRouter.get(
  '/due',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const flashcards = await flashcardService.getDueFlashcards(req.userId!, limit);

      res.json({ flashcards });
    } catch (error: any) {
      console.error('Get due flashcards error:', error);
      res.status(500).json({ error: 'Failed to get due flashcards', details: error.message });
    }
  }
);

// GET /api/flashcards/stats
flashcardsRouter.get(
  '/stats',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const stats = await flashcardService.getFlashcardStats(req.userId!);
      res.json(stats);
    } catch (error: any) {
      console.error('Get flashcard stats error:', error);
      res.status(500).json({ error: 'Failed to get stats', details: error.message });
    }
  }
);

// POST /api/flashcards
flashcardsRouter.post(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const input = createFlashcardSchema.parse(req.body);

      const flashcard = await flashcardService.createFlashcard(req.userId!, input);

      res.status(201).json(flashcard);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        res.status(400).json({ error: 'Invalid input', details: error.errors });
        return;
      }
      console.error('Create flashcard error:', error);
      res.status(500).json({ error: 'Failed to create flashcard', details: error.message });
    }
  }
);

// POST /api/flashcards/:id/review
flashcardsRouter.post(
  '/:id/review',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const input = reviewFlashcardSchema.parse(req.body);

      const flashcard = await flashcardService.reviewFlashcard(req.userId!, {
        flashcardId: req.params.id,
        quality: input.quality,
        timeSpentSeconds: input.timeSpentSeconds,
      });

      res.json(flashcard);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        res.status(400).json({ error: 'Invalid input', details: error.errors });
        return;
      }
      console.error('Review flashcard error:', error);
      res.status(500).json({ error: 'Failed to review flashcard', details: error.message });
    }
  }
);

// PUT /api/flashcards/:id
flashcardsRouter.put(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const updates = updateFlashcardSchema.parse(req.body);

      const flashcard = await flashcardService.updateFlashcard(req.userId!, req.params.id, updates);

      res.json(flashcard);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        res.status(400).json({ error: 'Invalid input', details: error.errors });
        return;
      }
      console.error('Update flashcard error:', error);
      res.status(500).json({ error: 'Failed to update flashcard', details: error.message });
    }
  }
);

// DELETE /api/flashcards/:id
flashcardsRouter.delete(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      await flashcardService.deleteFlashcard(req.userId!, req.params.id);
      res.json({ success: true, message: 'Flashcard deleted' });
    } catch (error: any) {
      console.error('Delete flashcard error:', error);
      res.status(500).json({ error: 'Failed to delete flashcard', details: error.message });
    }
  }
);

// POST /api/flashcards/generate
flashcardsRouter.post(
  '/generate',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { noteId, count = 5 } = req.body;

      if (!noteId) {
        res.status(400).json({ error: 'noteId is required' });
        return;
      }

      const flashcards = await flashcardService.generateFlashcardsFromNote(
        req.userId!,
        noteId,
        count
      );

      res.status(201).json({ flashcards });
    } catch (error: any) {
      console.error('Generate flashcards error:', error);
      res.status(500).json({ error: 'Failed to generate flashcards', details: error.message });
    }
  }
);

