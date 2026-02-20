import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase';

const router = Router();

// Get all goals for user
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    
    const { data: goals, error } = await supabase
      .from('goals')
      .select(`
        *,
        skill:skills(id, title)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Calculate current progress for each goal
    const goalsWithProgress = await Promise.all(goals.map(async (goal) => {
      const { data: progress } = await supabase.rpc('calculate_goal_progress', {
        p_user_id: userId,
        p_goal_id: goal.id
      });
      
      return {
        ...goal,
        current_value: progress || goal.current_value,
        is_completed: (progress || goal.current_value) >= goal.target_value
      };
    }));

    res.json(goalsWithProgress);
  } catch (error: any) {
    console.error('Error fetching goals:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create a new goal
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { title, description, goal_type, target_value, unit, skill_id, deadline } = req.body;

    if (!title || !goal_type || !target_value || !unit) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const { data: goal, error } = await supabase
      .from('goals')
      .insert({
        user_id: userId,
        title,
        description,
        goal_type,
        target_value,
        unit,
        skill_id: skill_id || null,
        deadline: deadline || null
      })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json(goal);
  } catch (error: any) {
    console.error('Error creating goal:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update a goal
router.put('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const updates = req.body;

    const { data: goal, error } = await supabase
      .from('goals')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;

    res.json(goal);
  } catch (error: any) {
    console.error('Error updating goal:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete a goal
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { id } = req.params;

    const { error } = await supabase
      .from('goals')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;

    res.status(204).send();
  } catch (error: any) {
    console.error('Error deleting goal:', error);
    res.status(500).json({ error: error.message });
  }
});

// Mark goal as complete
router.post('/:id/complete', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { id } = req.params;

    const { data: goal, error } = await supabase
      .from('goals')
      .update({
        is_completed: true,
        completed_at: new Date().toISOString()
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;

    res.json(goal);
  } catch (error: any) {
    console.error('Error completing goal:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

