import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase.js';
import { AppError } from '../middleware/errorHandler.js';

export const topicsRouter = Router();

const completeTopicSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  duration_minutes: z.number().int().min(1).max(1440).optional(),
  note: z.string().optional(),
});

// POST /api/topics/:topicId/complete - Mark a topic as complete
topicsRouter.post(
  '/:topicId/complete',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const body = completeTopicSchema.parse(req.body);

      // Verify topic ownership via roadmap -> skill
      const { data: topic, error: topicError } = await supabase
        .from('topics')
        .select('id, roadmap_id, roadmaps!inner(skill_id, skills!inner(user_id))')
        .eq('id', req.params.topicId)
        .single();

      if (topicError || !topic) {
        res.status(404).json({ error: 'Topic not found' });
        return;
      }

      // @ts-ignore - Supabase typing issue
      if (topic.roadmaps.skills.user_id !== req.userId) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      const completionDate = body.date || new Date().toISOString().split('T')[0];

      // If duration is provided, create a session
      if (body.duration_minutes) {
        // @ts-ignore
        const skillId = topic.roadmaps.skill_id;

        const { error: sessionError } = await supabase
          .from('sessions')
          .insert({
            user_id: req.userId,
            skill_id: skillId,
            topic_id: req.params.topicId,
            date: completionDate,
            duration_minutes: body.duration_minutes,
            note: body.note || null,
          });

        if (sessionError) throw new AppError(sessionError.message, 400);
      }

      // Mark topic as complete
      const { data: updatedTopic, error: updateError } = await supabase
        .from('topics')
        .update({ completed_at: new Date(completionDate).toISOString() })
        .eq('id', req.params.topicId)
        .select()
        .single();

      if (updateError) throw new AppError(updateError.message, 400);

      res.json(updatedTopic);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Validation error', details: error.errors });
        return;
      }
      throw error;
    }
  }
);

// GET /api/topics/:topicId - Get a topic
topicsRouter.get(
  '/:topicId',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Verify topic ownership via roadmap -> skill
      const { data: topic, error: topicError } = await supabase
        .from('topics')
        .select('*, roadmaps!inner(skill_id, skills!inner(user_id))')
        .eq('id', req.params.topicId)
        .single();

      if (topicError || !topic) {
        res.status(404).json({ error: 'Topic not found' });
        return;
      }

      // @ts-ignore - Supabase typing issue
      if (topic.roadmaps.skills.user_id !== req.userId) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      res.json(topic);
    } catch (error) {
      throw error;
    }
  }
);


