import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get all resources for user
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { skill_id, topic_id, type, completed } = req.query;

    let query = supabase
      .from('resources')
      .select(`
        *,
        skill:skills(id, title),
        topic:topics(id, title)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (skill_id) {
      query = query.eq('skill_id', skill_id);
    }

    if (topic_id) {
      query = query.eq('topic_id', topic_id);
    }

    if (type) {
      query = query.eq('resource_type', type);
    }

    if (completed !== undefined) {
      query = query.eq('is_completed', completed === 'true');
    }

    const { data: resources, error } = await query;

    if (error) throw error;

    res.json(resources);
  } catch (error: any) {
    console.error('Error fetching resources:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create a new resource
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { title, url, resource_type, description, notes, skill_id, topic_id } = req.body;

    if (!title || !url || !resource_type) {
      return res.status(400).json({ error: 'Missing required fields: title, url, resource_type' });
    }

    const { data: resource, error } = await supabase
      .from('resources')
      .insert({
        user_id: userId,
        title,
        url,
        resource_type,
        description,
        notes,
        skill_id: skill_id || null,
        topic_id: topic_id || null
      })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json(resource);
  } catch (error: any) {
    console.error('Error creating resource:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update a resource
router.put('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const updates = req.body;

    // If marking as completed, set completed_at
    if (updates.is_completed === true && !updates.completed_at) {
      updates.completed_at = new Date().toISOString();
    }

    const { data: resource, error } = await supabase
      .from('resources')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;

    res.json(resource);
  } catch (error: any) {
    console.error('Error updating resource:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete a resource
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { id } = req.params;

    const { error } = await supabase
      .from('resources')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;

    res.status(204).send();
  } catch (error: any) {
    console.error('Error deleting resource:', error);
    res.status(500).json({ error: error.message });
  }
});

// Toggle resource completion
router.post('/:id/toggle-complete', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { id } = req.params;

    // Get current state
    const { data: current, error: fetchError } = await supabase
      .from('resources')
      .select('is_completed')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchError) throw fetchError;

    // Toggle
    const { data: resource, error } = await supabase
      .from('resources')
      .update({
        is_completed: !current.is_completed,
        completed_at: !current.is_completed ? new Date().toISOString() : null
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;

    res.json(resource);
  } catch (error: any) {
    console.error('Error toggling resource completion:', error);
    res.status(500).json({ error: error.message });
  }
});

// Rate a resource
router.post('/:id/rate', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const { rating } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    const { data: resource, error } = await supabase
      .from('resources')
      .update({ rating })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;

    res.json(resource);
  } catch (error: any) {
    console.error('Error rating resource:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

