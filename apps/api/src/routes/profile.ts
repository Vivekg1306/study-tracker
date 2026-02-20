import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

// GET /api/profile
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    
    // Return empty profile if doesn't exist
    if (!data) {
      return res.json({
        user_id: userId,
        full_name: null,
        display_name: null,
        bio: null,
        avatar_url: null,
        avatar_type: 'default',
        location: null,
        timezone: 'UTC',
      });
    }

    res.json(data);
  } catch (error: any) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/profile
router.put('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const {
      full_name,
      display_name,
      bio,
      avatar_url,
      avatar_type,
      avatar_seed,
      location,
      timezone,
      preferred_language,
      study_goal_hours_per_week,
      learning_style,
      interests,
      career_goals,
      is_public,
      social_links,
    } = req.body;

    const { data, error } = await supabase
      .from('user_profiles')
      .upsert({
        user_id: userId,
        full_name,
        display_name,
        bio,
        avatar_url,
        avatar_type,
        avatar_seed,
        location,
        timezone,
        preferred_language,
        study_goal_hours_per_week,
        learning_style,
        interests,
        career_goals,
        is_public,
        social_links,
      })
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error: any) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/profile/avatar/generate
router.post('/avatar/generate', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Generate random seed for DiceBear
    const seed = Math.random().toString(36).substring(7);
    const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;

    const { data, error } = await supabase
      .from('user_profiles')
      .upsert({
        user_id: userId,
        avatar_url: avatarUrl,
        avatar_type: 'generated',
        avatar_seed: seed,
      })
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error: any) {
    console.error('Generate avatar error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

