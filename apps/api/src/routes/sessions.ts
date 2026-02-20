import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase.js';
import { AppError } from '../middleware/errorHandler.js';

export const sessionsRouter = Router();

const createSessionSchema = z.object({
  skillId: z.string().uuid(),
  topicId: z.string().uuid().optional().nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  duration_minutes: z.number().int().min(1).max(1440),
  note: z.string().optional(),
});

// POST /api/sessions - Create a new session
sessionsRouter.post(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const body = createSessionSchema.parse(req.body);

      // Verify skill ownership
      const { data: skill, error: skillError } = await supabase
        .from('skills')
        .select('id')
        .eq('id', body.skillId)
        .eq('user_id', req.userId)
        .single();

      if (skillError || !skill) {
        res.status(404).json({ error: 'Skill not found' });
        return;
      }

      // If topicId provided, verify it belongs to the skill
      if (body.topicId) {
        const { data: topic, error: topicError } = await supabase
          .from('topics')
          .select('id, roadmaps!inner(skill_id)')
          .eq('id', body.topicId)
          .single();

        if (topicError || !topic) {
          res.status(404).json({ error: 'Topic not found' });
          return;
        }

        // @ts-ignore
        if (topic.roadmaps.skill_id !== body.skillId) {
          res.status(400).json({ error: 'Topic does not belong to this skill' });
          return;
        }
      }

      // Validate date is not in the future
      const sessionDate = new Date(body.date);
      const today = new Date();
      today.setHours(23, 59, 59, 999);

      if (sessionDate > today) {
        res.status(400).json({ error: 'Cannot log sessions for future dates' });
        return;
      }

      const { data, error } = await supabase
        .from('sessions')
        .insert({
          user_id: req.userId,
          skill_id: body.skillId,
          topic_id: body.topicId || null,
          date: body.date,
          duration_minutes: body.duration_minutes,
          note: body.note || null,
        })
        .select()
        .single();

      if (error) throw new AppError(error.message, 400);

      res.status(201).json(data);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Validation error', details: error.errors });
        return;
      }
      throw error;
    }
  }
);

// GET /api/sessions - Get sessions with filters
sessionsRouter.get(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      let query = supabase
        .from('sessions')
        .select('*')
        .eq('user_id', req.userId);

      if (req.query.skillId) {
        query = query.eq('skill_id', req.query.skillId as string);
      }

      if (req.query.from) {
        query = query.gte('date', req.query.from as string);
      }

      if (req.query.to) {
        query = query.lte('date', req.query.to as string);
      }

      query = query.order('date', { ascending: false });

      const { data, error } = await query;

      if (error) throw new AppError(error.message, 400);

      res.json(data || []);
    } catch (error) {
      throw error;
    }
  }
);


