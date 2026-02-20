import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase.js';
import { AppError } from '../middleware/errorHandler.js';
import { computeSkillProgress } from '../services/progressService.js';

export const skillsRouter = Router();

const createSkillSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
});

// POST /api/skills - Create a new skill
skillsRouter.post(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const body = createSkillSchema.parse(req.body);

      const { data, error } = await supabase
        .from('skills')
        .insert({
          user_id: req.userId,
          title: body.title,
          description: body.description || null,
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

// GET /api/skills - Get all skills for the user
skillsRouter.get(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { data, error } = await supabase
        .from('skills')
        .select('*')
        .eq('user_id', req.userId)
        .order('created_at', { ascending: false });

      if (error) throw new AppError(error.message, 400);

      res.json(data || []);
    } catch (error) {
      throw error;
    }
  }
);

// GET /api/skills/:id - Get a single skill
skillsRouter.get(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { data, error } = await supabase
        .from('skills')
        .select('*')
        .eq('id', req.params.id)
        .eq('user_id', req.userId)
        .single();

      if (error || !data) {
        res.status(404).json({ error: 'Skill not found' });
        return;
      }

      res.json(data);
    } catch (error) {
      throw error;
    }
  }
);

// GET /api/skills/:skillId/topics - Get topics for a skill
skillsRouter.get(
  '/:skillId/topics',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Verify skill ownership
      const { data: skill, error: skillError } = await supabase
        .from('skills')
        .select('id')
        .eq('id', req.params.skillId)
        .eq('user_id', req.userId)
        .single();

      if (skillError || !skill) {
        res.status(404).json({ error: 'Skill not found' });
        return;
      }

      // Get roadmaps and topics
      const { data: roadmaps, error: roadmapsError } = await supabase
        .from('roadmaps')
        .select('id, title, created_at')
        .eq('skill_id', req.params.skillId);

      if (roadmapsError) throw new AppError(roadmapsError.message, 400);

      // Get all topics for these roadmaps
      const roadmapIds = roadmaps?.map((r) => r.id) || [];

      if (roadmapIds.length === 0) {
        res.json([]);
        return;
      }

      const { data: topics, error: topicsError } = await supabase
        .from('topics')
        .select('*')
        .in('roadmap_id', roadmapIds)
        .order('order_index', { ascending: true });

      if (topicsError) throw new AppError(topicsError.message, 400);

      res.json(topics || []);
    } catch (error) {
      throw error;
    }
  }
);

// GET /api/skills/:skillId/progress - Get progress for a skill
skillsRouter.get(
  '/:skillId/progress',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Verify skill ownership
      const { data: skill, error: skillError } = await supabase
        .from('skills')
        .select('id')
        .eq('id', req.params.skillId)
        .eq('user_id', req.userId)
        .single();

      if (skillError || !skill) {
        res.status(404).json({ error: 'Skill not found' });
        return;
      }

      const targetMinutesPerDay = req.query.target_minutes_per_day
        ? parseInt(req.query.target_minutes_per_day as string)
        : 60;

      const progress = await computeSkillProgress(
        req.userId!,
        req.params.skillId,
        targetMinutesPerDay
      );

      res.json(progress);
    } catch (error) {
      throw error;
    }
  }
);

// GET /api/skills/:skillId/sessions - Get sessions for a skill
skillsRouter.get(
  '/:skillId/sessions',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Verify skill ownership
      const { data: skill, error: skillError } = await supabase
        .from('skills')
        .select('id')
        .eq('id', req.params.skillId)
        .eq('user_id', req.userId)
        .single();

      if (skillError || !skill) {
        res.status(404).json({ error: 'Skill not found' });
        return;
      }

      let query = supabase
        .from('sessions')
        .select('*')
        .eq('skill_id', req.params.skillId)
        .eq('user_id', req.userId);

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

// POST /api/skills/:skillId/roadmaps - Create a roadmap for a skill
skillsRouter.post(
  '/:skillId/roadmaps',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Verify skill ownership
      const { data: skill, error: skillError } = await supabase
        .from('skills')
        .select('id')
        .eq('id', req.params.skillId)
        .eq('user_id', req.userId)
        .single();

      if (skillError || !skill) {
        res.status(404).json({ error: 'Skill not found' });
        return;
      }

      const { title } = req.body;

      const { data, error } = await supabase
        .from('roadmaps')
        .insert({
          skill_id: req.params.skillId,
          title: title || null,
        })
        .select()
        .single();

      if (error) throw new AppError(error.message, 400);

      res.status(201).json(data);
    } catch (error) {
      throw error;
    }
  }
);

// GET /api/skills/:skillId/export - Export sessions as CSV
skillsRouter.get(
  '/:skillId/export',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Verify skill ownership
      const { data: skill, error: skillError } = await supabase
        .from('skills')
        .select('id, title')
        .eq('id', req.params.skillId)
        .eq('user_id', req.userId)
        .single();

      if (skillError || !skill) {
        res.status(404).json({ error: 'Skill not found' });
        return;
      }

      // Get sessions with optional date filters
      let query = supabase
        .from('sessions')
        .select('date, duration_minutes, note, topic_id, topics(title)')
        .eq('skill_id', req.params.skillId)
        .eq('user_id', req.userId);

      if (req.query.from) {
        query = query.gte('date', req.query.from as string);
      }

      if (req.query.to) {
        query = query.lte('date', req.query.to as string);
      }

      query = query.order('date', { ascending: false });

      const { data: sessions, error: sessionsError } = await query;

      if (sessionsError) throw new AppError(sessionsError.message, 400);

      // Generate CSV
      const csvRows = [
        'Date,Duration (minutes),Topic,Note',
        ...(sessions || []).map((session: any) => {
          const topic = session.topics?.title || '';
          const note = (session.note || '').replace(/"/g, '""'); // Escape quotes
          return `${session.date},${session.duration_minutes},"${topic}","${note}"`;
        }),
      ];

      const csv = csvRows.join('\n');

      // Set headers for download
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${skill.title.replace(/[^a-z0-9]/gi, '_')}_sessions.csv"`
      );
      res.send(csv);
    } catch (error) {
      throw error;
    }
  }
);

