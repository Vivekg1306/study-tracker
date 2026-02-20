import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Log a pomodoro session
router.post('/sessions', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { 
      skill_id, 
      topic_id, 
      focus_duration, 
      break_duration = 0, 
      sessions_completed = 1,
      ambient_sound,
      notes 
    } = req.body;

    if (!focus_duration || focus_duration <= 0) {
      return res.status(400).json({ error: 'focus_duration is required and must be positive' });
    }

    const { data: session, error } = await supabase
      .from('pomodoro_sessions')
      .insert({
        user_id: userId,
        skill_id: skill_id || null,
        topic_id: topic_id || null,
        session_date: new Date().toISOString().split('T')[0],
        focus_duration,
        break_duration,
        sessions_completed,
        ambient_sound,
        notes
      })
      .select()
      .single();

    if (error) throw error;

    // Also log as a regular study session
    if (skill_id) {
      await supabase
        .from('sessions')
        .insert({
          user_id: userId,
          skill_id,
          topic_id: topic_id || null,
          date: new Date().toISOString().split('T')[0],
          duration_minutes: focus_duration,
          note: notes || `Pomodoro: ${sessions_completed} session(s)`
        });
    }

    res.status(201).json(session);
  } catch (error: any) {
    console.error('Error logging pomodoro session:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get pomodoro sessions history
router.get('/sessions', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { from, to, skill_id, limit = 50 } = req.query;

    let query = supabase
      .from('pomodoro_sessions')
      .select(`
        *,
        skill:skills(id, title),
        topic:topics(id, title)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(Number(limit));

    if (from) {
      query = query.gte('session_date', from);
    }

    if (to) {
      query = query.lte('session_date', to);
    }

    if (skill_id) {
      query = query.eq('skill_id', skill_id);
    }

    const { data: sessions, error } = await query;

    if (error) throw error;

    res.json(sessions);
  } catch (error: any) {
    console.error('Error fetching pomodoro sessions:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get pomodoro statistics
router.get('/stats', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { from, to } = req.query;

    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    // Today's stats
    const { data: todaySessions } = await supabase
      .from('pomodoro_sessions')
      .select('focus_duration, sessions_completed')
      .eq('user_id', userId)
      .eq('session_date', today);

    const todayFocusMinutes = todaySessions?.reduce((sum, s) => sum + (s.focus_duration || 0), 0) || 0;
    const todaySessionCount = todaySessions?.reduce((sum, s) => sum + (s.sessions_completed || 0), 0) || 0;

    // This week's stats
    const { data: weekSessions } = await supabase
      .from('pomodoro_sessions')
      .select('focus_duration, sessions_completed, session_date')
      .eq('user_id', userId)
      .gte('session_date', weekAgo)
      .lte('session_date', today);

    const weekFocusMinutes = weekSessions?.reduce((sum, s) => sum + (s.focus_duration || 0), 0) || 0;
    const weekSessionCount = weekSessions?.reduce((sum, s) => sum + (s.sessions_completed || 0), 0) || 0;

    // Active days this week
    const activeDays = new Set(weekSessions?.map(s => s.session_date)).size;

    // All-time stats
    const { data: allTimeSessions } = await supabase
      .from('pomodoro_sessions')
      .select('focus_duration, sessions_completed')
      .eq('user_id', userId);

    const totalFocusMinutes = allTimeSessions?.reduce((sum, s) => sum + (s.focus_duration || 0), 0) || 0;
    const totalSessionCount = allTimeSessions?.reduce((sum, s) => sum + (s.sessions_completed || 0), 0) || 0;

    res.json({
      today: {
        focus_minutes: todayFocusMinutes,
        sessions: todaySessionCount
      },
      week: {
        focus_minutes: weekFocusMinutes,
        sessions: weekSessionCount,
        active_days: activeDays
      },
      all_time: {
        focus_minutes: totalFocusMinutes,
        sessions: totalSessionCount
      }
    });
  } catch (error: any) {
    console.error('Error fetching pomodoro stats:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

