import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import * as learningPlannerService from '../services/learningPlannerService.js';
import * as aiService from '../services/aiService.js';

export const learningPlansRouter = Router();

// Validation schemas
const createLearningPlanSchema = z.object({
  subject: z.string().min(1),
  days: z.number().int().min(1).max(365),
  hoursPerDay: z.number().min(0.5).max(24),
  currentLevel: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
});

const updateStatusSchema = z.object({
  status: z.enum(['active', 'paused', 'abandoned', 'completed']),
});

// POST /api/learning-plans
learningPlansRouter.post(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const input = createLearningPlanSchema.parse(req.body);

      const result = await learningPlannerService.createLearningPlan(req.userId!, {
        subject: input.subject,
        days: input.days,
        hoursPerDay: input.hoursPerDay,
        currentLevel: input.currentLevel,
      });

      res.status(201).json(result);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        res.status(400).json({ error: 'Invalid input', details: error.errors });
        return;
      }
      console.error('Create learning plan error:', error);
      res.status(500).json({ error: 'Failed to create learning plan', details: error.message });
    }
  }
);

// GET /api/learning-plans
learningPlansRouter.get(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const status = req.query.status as string | undefined;
      const plans = await learningPlannerService.getUserLearningPlans(req.userId!, status);

      res.json({ plans });
    } catch (error: any) {
      console.error('Get learning plans error:', error);
      res.status(500).json({ error: 'Failed to get learning plans', details: error.message });
    }
  }
);

// GET /api/learning-plans/:id
learningPlansRouter.get(
  '/:id',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const plan = await learningPlannerService.getLearningPlan(req.userId!, req.params.id);

      res.json(plan);
    } catch (error: any) {
      console.error('Get learning plan error:', error);
      res.status(404).json({ error: 'Learning plan not found', details: error.message });
    }
  }
);

// GET /api/learning-plans/:id/schedule/today
learningPlansRouter.get(
  '/:id/schedule/today',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const schedule = await learningPlannerService.getTodaySchedule(req.userId!, req.params.id);

      if (!schedule) {
        res.status(404).json({ error: 'No schedule for today or plan not found' });
        return;
      }

      res.json(schedule);
    } catch (error: any) {
      console.error('Get today schedule error:', error);
      res.status(500).json({ error: 'Failed to get schedule', details: error.message });
    }
  }
);

// GET /api/learning-plans/:id/report
learningPlansRouter.get(
  '/:id/report',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const report = await learningPlannerService.generateProgressReport(req.userId!, req.params.id);

      res.json(report);
    } catch (error: any) {
      console.error('Generate progress report error:', error);
      res.status(500).json({ error: 'Failed to generate report', details: error.message });
    }
  }
);

// PUT /api/learning-plans/:id/status
learningPlansRouter.put(
  '/:id/status',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { status } = updateStatusSchema.parse(req.body);

      await learningPlannerService.updatePlanStatus(req.userId!, req.params.id, status);

      res.json({ success: true, message: `Plan status updated to ${status}` });
    } catch (error: any) {
      if (error.name === 'ZodError') {
        res.status(400).json({ error: 'Invalid input', details: error.errors });
        return;
      }
      console.error('Update plan status error:', error);
      res.status(500).json({ error: 'Failed to update plan status', details: error.message });
    }
  }
);

// POST /api/learning-plans/:id/update-progress
learningPlansRouter.post(
  '/:id/update-progress',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      await learningPlannerService.updatePlanProgress(req.userId!, req.params.id);

      res.json({ success: true, message: 'Progress updated' });
    } catch (error: any) {
      console.error('Update progress error:', error);
      res.status(500).json({ error: 'Failed to update progress', details: error.message });
    }
  }
);

