import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

// GET /api/journal/entries
router.get('/entries', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { limit = 30 } = req.query;

    const { data, error } = await supabase
      .from('journal_entries')
      .select('*')
      .eq('user_id', userId)
      .order('entry_date', { ascending: false })
      .limit(Number(limit));

    if (error) throw error;
    res.json(data || []);
  } catch (error: any) {
    console.error('Get journal entries error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/journal/entries/:date
router.get('/entries/:date', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { date } = req.params;

    const { data, error } = await supabase
      .from('journal_entries')
      .select('*')
      .eq('user_id', userId)
      .eq('entry_date', date)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    res.json(data || null);
  } catch (error: any) {
    console.error('Get journal entry error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/journal/entries
router.post('/entries', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const {
      entry_date,
      mood,
      energy_level,
      what_learned,
      challenges,
      wins,
      goals_tomorrow,
      reflection,
      study_time_minutes,
      topics_covered,
    } = req.body;

    const { data, error } = await supabase
      .from('journal_entries')
      .upsert({
        user_id: userId,
        entry_date,
        mood,
        energy_level,
        what_learned,
        challenges,
        wins,
        goals_tomorrow,
        reflection,
        study_time_minutes,
        topics_covered,
      })
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error: any) {
    console.error('Create/update journal entry error:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/journal/entries/:id
router.delete('/entries/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    const { error } = await supabase
      .from('journal_entries')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
    res.json({ success: true });
  } catch (error: any) {
    console.error('Delete journal entry error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

