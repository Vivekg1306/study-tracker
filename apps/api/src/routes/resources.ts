import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

// GET /api/resources/topic/:topicId
router.get('/topic/:topicId', async (req: Request, res: Response) => {
  try {
    const { topicId } = req.params;

    const { data, error } = await supabase
      .from('topic_resources')
      .select('*')
      .eq('topic_id', topicId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data || []);
  } catch (error: any) {
    console.error('Get topic resources error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/resources
router.post('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { topic_id, skill_id, type, title, url, thumbnail_url, duration, provider, is_free, metadata } = req.body;

    const { data, error } = await supabase
      .from('topic_resources')
      .insert([
        {
          topic_id,
          skill_id,
          user_id: userId,
          type,
          title,
          url,
          thumbnail_url,
          duration,
          provider,
          is_free,
          ai_suggested: false,
          metadata,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error: any) {
    console.error('Create resource error:', error);
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/resources/:id/progress
router.put('/:id/progress', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;
    const { progress_percentage, progress_seconds, total_seconds, completed } = req.body;

    const { data, error } = await supabase
      .from('resource_progress')
      .upsert({
        user_id: userId,
        resource_id: id,
        progress_percentage,
        progress_seconds,
        total_seconds,
        completed,
        last_accessed_at: new Date().toISOString(),
        completed_at: completed ? new Date().toISOString() : null,
      })
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error: any) {
    console.error('Update progress error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

