import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase.js';
import { AppError } from '../middleware/errorHandler.js';

export const timetablesRouter = Router();

const createTimetableSchema = z.object({
  skillId: z.string().uuid().optional().nullable(),
  title: z.string().optional(),
  timezone: z.string().optional(),
});

const createSlotSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  start_time: z.string().regex(/^\d{2}:\d{2}$/),
  end_time: z.string().regex(/^\d{2}:\d{2}$/),
  default_duration_minutes: z.number().int().min(1).optional(),
  topicId: z.string().uuid().optional().nullable(),
  label: z.string().optional(),
});

const markDoneSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  duration_minutes: z.number().int().min(1).max(1440),
  note: z.string().optional(),
});

// POST /api/timetables - Create a new timetable
timetablesRouter.post(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const body = createTimetableSchema.parse(req.body);

      // If skillId provided, verify ownership
      if (body.skillId) {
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
      }

      const { data, error } = await supabase
        .from('timetables')
        .insert({
          user_id: req.userId,
          skill_id: body.skillId || null,
          title: body.title || 'My Weekly Timetable',
          timezone: body.timezone || 'Asia/Kolkata',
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

// GET /api/timetables - Get all timetables for the user
timetablesRouter.get(
  '/',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { data, error } = await supabase
        .from('timetables')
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

// POST /api/timetables/:id/slots - Create a slot in a timetable
timetablesRouter.post(
  '/:id/slots',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const body = createSlotSchema.parse(req.body);

      // Verify timetable ownership
      const { data: timetable, error: timetableError } = await supabase
        .from('timetables')
        .select('id')
        .eq('id', req.params.id)
        .eq('user_id', req.userId)
        .single();

      if (timetableError || !timetable) {
        res.status(404).json({ error: 'Timetable not found' });
        return;
      }

      const { data, error } = await supabase
        .from('slots')
        .insert({
          timetable_id: req.params.id,
          weekday: body.weekday,
          start_time: body.start_time,
          end_time: body.end_time,
          default_duration_minutes: body.default_duration_minutes || null,
          topic_id: body.topicId || null,
          label: body.label || null,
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

// GET /api/timetables/:id/week - Get week view
timetablesRouter.get(
  '/:id/week',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Verify timetable ownership
      const { data: timetable, error: timetableError } = await supabase
        .from('timetables')
        .select('*')
        .eq('id', req.params.id)
        .eq('user_id', req.userId)
        .single();

      if (timetableError || !timetable) {
        res.status(404).json({ error: 'Timetable not found' });
        return;
      }

      // Get all slots for this timetable
      const { data: slots, error: slotsError } = await supabase
        .from('slots')
        .select('*')
        .eq('timetable_id', req.params.id)
        .order('weekday', { ascending: true })
        .order('start_time', { ascending: true });

      if (slotsError) throw new AppError(slotsError.message, 400);

      // Get instances for the week if startDate provided
      let instances: any[] = [];
      if (req.query.startDate) {
        const startDate = new Date(req.query.startDate as string);
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + 6);

        const { data: instancesData, error: instancesError } = await supabase
          .from('slot_instances')
          .select('*')
          .in('slot_id', slots?.map((s) => s.id) || [])
          .gte('date', startDate.toISOString().split('T')[0])
          .lte('date', endDate.toISOString().split('T')[0]);

        if (instancesError) throw new AppError(instancesError.message, 400);
        instances = instancesData || [];
      }

      res.json({
        timetable,
        slots: slots || [],
        instances,
      });
    } catch (error) {
      throw error;
    }
  }
);

// PUT /api/timetables/:id/slots/:slotId - Update a slot
timetablesRouter.put(
  '/:id/slots/:slotId',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Verify timetable ownership
      const { data: timetable, error: timetableError } = await supabase
        .from('timetables')
        .select('id')
        .eq('id', req.params.id)
        .eq('user_id', req.userId)
        .single();

      if (timetableError || !timetable) {
        res.status(404).json({ error: 'Timetable not found' });
        return;
      }

      // Verify slot exists
      const { data: existingSlot, error: slotCheckError } = await supabase
        .from('slots')
        .select('id')
        .eq('id', req.params.slotId)
        .eq('timetable_id', req.params.id)
        .single();

      if (slotCheckError || !existingSlot) {
        res.status(404).json({ error: 'Slot not found' });
        return;
      }

      // Update the slot
      const updateData: any = {};
      if (req.body.weekday !== undefined) updateData.weekday = req.body.weekday;
      if (req.body.start_time !== undefined) updateData.start_time = req.body.start_time;
      if (req.body.end_time !== undefined) updateData.end_time = req.body.end_time;
      if (req.body.default_duration_minutes !== undefined) updateData.default_duration_minutes = req.body.default_duration_minutes;
      if (req.body.topicId !== undefined) updateData.topic_id = req.body.topicId;
      if (req.body.label !== undefined) updateData.label = req.body.label;

      const { data, error } = await supabase
        .from('slots')
        .update(updateData)
        .eq('id', req.params.slotId)
        .select()
        .single();

      if (error) throw new AppError(error.message, 400);

      res.json(data);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Validation error', details: error.errors });
        return;
      }
      throw error;
    }
  }
);

// DELETE /api/timetables/:id/slots/:slotId - Delete a slot
timetablesRouter.delete(
  '/:id/slots/:slotId',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Verify timetable ownership
      const { data: timetable, error: timetableError } = await supabase
        .from('timetables')
        .select('id')
        .eq('id', req.params.id)
        .eq('user_id', req.userId)
        .single();

      if (timetableError || !timetable) {
        res.status(404).json({ error: 'Timetable not found' });
        return;
      }

      // Verify slot exists
      const { data: existingSlot, error: slotCheckError } = await supabase
        .from('slots')
        .select('id')
        .eq('id', req.params.slotId)
        .eq('timetable_id', req.params.id)
        .single();

      if (slotCheckError || !existingSlot) {
        res.status(404).json({ error: 'Slot not found' });
        return;
      }

      // Delete associated slot instances first
      await supabase
        .from('slot_instances')
        .delete()
        .eq('slot_id', req.params.slotId);

      // Delete the slot
      const { error } = await supabase
        .from('slots')
        .delete()
        .eq('id', req.params.slotId);

      if (error) throw new AppError(error.message, 400);

      res.status(204).send();
    } catch (error) {
      throw error;
    }
  }
);

// POST /api/timetables/:id/slots/:slotId/mark-done - Mark a slot as done
timetablesRouter.post(
  '/:id/slots/:slotId/mark-done',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const body = markDoneSchema.parse(req.body);

      // Verify timetable ownership
      const { data: timetable, error: timetableError } = await supabase
        .from('timetables')
        .select('id, skill_id')
        .eq('id', req.params.id)
        .eq('user_id', req.userId)
        .single();

      if (timetableError || !timetable) {
        res.status(404).json({ error: 'Timetable not found' });
        return;
      }

      // Get slot
      const { data: slot, error: slotError } = await supabase
        .from('slots')
        .select('*')
        .eq('id', req.params.slotId)
        .eq('timetable_id', req.params.id)
        .single();

      if (slotError || !slot) {
        res.status(404).json({ error: 'Slot not found' });
        return;
      }

      // Create session
      if (!timetable.skill_id) {
        res.status(400).json({ error: 'Timetable must be linked to a skill' });
        return;
      }

      const { data: session, error: sessionError } = await supabase
        .from('sessions')
        .insert({
          user_id: req.userId,
          skill_id: timetable.skill_id,
          topic_id: slot.topic_id || null,
          date: body.date,
          duration_minutes: body.duration_minutes,
          note: body.note || null,
          mapped_slot_id: slot.id,
        })
        .select()
        .single();

      if (sessionError) throw new AppError(sessionError.message, 400);

      // Create or update slot instance
      const { data: instance, error: instanceError } = await supabase
        .from('slot_instances')
        .upsert(
          {
            slot_id: slot.id,
            date: body.date,
            status: 'done',
            mapped_session_id: session.id,
          },
          { onConflict: 'slot_id,date' }
        )
        .select()
        .single();

      if (instanceError) throw new AppError(instanceError.message, 400);

      res.json({ session, instance });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Validation error', details: error.errors });
        return;
      }
      throw error;
    }
  }
);


