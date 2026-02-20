import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase.js';
import { AppError } from '../middleware/errorHandler.js';

export const roadmapsRouter = Router();

const createTopicSchema = z.object({
  parentTopicId: z.string().uuid().optional().nullable(),
  title: z.string().min(1).max(200),
  est_minutes: z.number().int().min(0).optional(),
  order_index: z.number().int().min(0).optional(),
});

// POST /api/roadmaps/:roadmapId/topics - Create a topic
roadmapsRouter.post(
  '/:roadmapId/topics',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const body = createTopicSchema.parse(req.body);

      // Verify roadmap ownership via skill
      const { data: roadmap, error: roadmapError } = await supabase
        .from('roadmaps')
        .select('id, skill_id, skills!inner(user_id)')
        .eq('id', req.params.roadmapId)
        .single();

      if (roadmapError || !roadmap) {
        res.status(404).json({ error: 'Roadmap not found' });
        return;
      }

      // @ts-ignore - Supabase typing issue
      if (roadmap.skills.user_id !== req.userId) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      const { data, error } = await supabase
        .from('topics')
        .insert({
          roadmap_id: req.params.roadmapId,
          parent_topic_id: body.parentTopicId || null,
          title: body.title,
          est_minutes: body.est_minutes || 0,
          order_index: body.order_index || 0,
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

// GET /api/roadmaps/:roadmapId/topics - Get topics for a roadmap
roadmapsRouter.get(
  '/:roadmapId/topics',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Verify roadmap ownership via skill
      const { data: roadmap, error: roadmapError } = await supabase
        .from('roadmaps')
        .select('id, skill_id, skills!inner(user_id)')
        .eq('id', req.params.roadmapId)
        .single();

      if (roadmapError || !roadmap) {
        res.status(404).json({ error: 'Roadmap not found' });
        return;
      }

      // @ts-ignore - Supabase typing issue
      if (roadmap.skills.user_id !== req.userId) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      const { data, error } = await supabase
        .from('topics')
        .select('*')
        .eq('roadmap_id', req.params.roadmapId)
        .order('order_index', { ascending: true });

      if (error) throw new AppError(error.message, 400);

      res.json(data || []);
    } catch (error) {
      throw error;
    }
  }
);


