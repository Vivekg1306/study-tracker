import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase';

const router = Router();

// Get user settings
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;

    let { data: settings, error } = await supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code === 'PGRST116') {
      // No settings found, create default
      const { data: newSettings, error: createError } = await supabase
        .from('user_settings')
        .insert({ user_id: userId })
        .select()
        .single();

      if (createError) throw createError;
      settings = newSettings;
    } else if (error) {
      throw error;
    }

    res.json(settings);
  } catch (error: any) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update user settings
router.put('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const updates = req.body;

    // Remove any fields that shouldn't be updated directly
    delete updates.id;
    delete updates.user_id;
    delete updates.created_at;
    delete updates.updated_at;

    // First, try to update
    let { data: settings, error } = await supabase
      .from('user_settings')
      .update(updates)
      .eq('user_id', userId)
      .select()
      .single();

    if (error && error.code === 'PGRST116') {
      // No settings found, create with provided values
      const { data: newSettings, error: createError } = await supabase
        .from('user_settings')
        .insert({ user_id: userId, ...updates })
        .select()
        .single();

      if (createError) throw createError;
      settings = newSettings;
    } else if (error) {
      throw error;
    }

    res.json(settings);
  } catch (error: any) {
    console.error('Error updating settings:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update specific setting category
router.patch('/theme', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { theme, accent_color } = req.body;

    const updates: any = {};
    if (theme) updates.theme = theme;
    if (accent_color) updates.accent_color = accent_color;

    const { data: settings, error } = await supabase
      .from('user_settings')
      .upsert({ 
        user_id: userId, 
        ...updates 
      }, { 
        onConflict: 'user_id' 
      })
      .select()
      .single();

    if (error) throw error;

    res.json(settings);
  } catch (error: any) {
    console.error('Error updating theme settings:', error);
    res.status(500).json({ error: error.message });
  }
});

router.patch('/notifications', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { 
      notify_study_reminders, 
      notify_daily_challenges, 
      notify_achievements,
      notify_streak_alerts,
      sound_enabled 
    } = req.body;

    const updates: any = {};
    if (notify_study_reminders !== undefined) updates.notify_study_reminders = notify_study_reminders;
    if (notify_daily_challenges !== undefined) updates.notify_daily_challenges = notify_daily_challenges;
    if (notify_achievements !== undefined) updates.notify_achievements = notify_achievements;
    if (notify_streak_alerts !== undefined) updates.notify_streak_alerts = notify_streak_alerts;
    if (sound_enabled !== undefined) updates.sound_enabled = sound_enabled;

    const { data: settings, error } = await supabase
      .from('user_settings')
      .upsert({ 
        user_id: userId, 
        ...updates 
      }, { 
        onConflict: 'user_id' 
      })
      .select()
      .single();

    if (error) throw error;

    res.json(settings);
  } catch (error: any) {
    console.error('Error updating notification settings:', error);
    res.status(500).json({ error: error.message });
  }
});

router.patch('/pomodoro', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { 
      pomodoro_focus_duration, 
      pomodoro_short_break, 
      pomodoro_long_break,
      pomodoro_auto_start_breaks,
      pomodoro_auto_start_pomodoros 
    } = req.body;

    const updates: any = {};
    if (pomodoro_focus_duration !== undefined) updates.pomodoro_focus_duration = pomodoro_focus_duration;
    if (pomodoro_short_break !== undefined) updates.pomodoro_short_break = pomodoro_short_break;
    if (pomodoro_long_break !== undefined) updates.pomodoro_long_break = pomodoro_long_break;
    if (pomodoro_auto_start_breaks !== undefined) updates.pomodoro_auto_start_breaks = pomodoro_auto_start_breaks;
    if (pomodoro_auto_start_pomodoros !== undefined) updates.pomodoro_auto_start_pomodoros = pomodoro_auto_start_pomodoros;

    const { data: settings, error } = await supabase
      .from('user_settings')
      .upsert({ 
        user_id: userId, 
        ...updates 
      }, { 
        onConflict: 'user_id' 
      })
      .select()
      .single();

    if (error) throw error;

    res.json(settings);
  } catch (error: any) {
    console.error('Error updating pomodoro settings:', error);
    res.status(500).json({ error: error.message });
  }
});

router.patch('/accessibility', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { reduced_motion, high_contrast, font_size } = req.body;

    const updates: any = {};
    if (reduced_motion !== undefined) updates.reduced_motion = reduced_motion;
    if (high_contrast !== undefined) updates.high_contrast = high_contrast;
    if (font_size !== undefined) updates.font_size = font_size;

    const { data: settings, error } = await supabase
      .from('user_settings')
      .upsert({ 
        user_id: userId, 
        ...updates 
      }, { 
        onConflict: 'user_id' 
      })
      .select()
      .single();

    if (error) throw error;

    res.json(settings);
  } catch (error: any) {
    console.error('Error updating accessibility settings:', error);
    res.status(500).json({ error: error.message });
  }
});

// Reset settings to defaults
router.post('/reset', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;

    // Delete existing settings
    await supabase
      .from('user_settings')
      .delete()
      .eq('user_id', userId);

    // Create new with defaults
    const { data: settings, error } = await supabase
      .from('user_settings')
      .insert({ user_id: userId })
      .select()
      .single();

    if (error) throw error;

    res.json(settings);
  } catch (error: any) {
    console.error('Error resetting settings:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

