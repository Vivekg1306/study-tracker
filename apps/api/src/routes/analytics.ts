import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase.js';
import { AppError } from '../middleware/errorHandler.js';

export const analyticsRouter = Router();

// GET /api/analytics/summary - Get overall analytics summary
analyticsRouter.get(
  '/summary',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const from = req.query.from as string;
      const to = req.query.to as string;

      // Get total study time
      let query = supabase
        .from('sessions')
        .select('duration_minutes, date')
        .eq('user_id', req.userId!);

      if (from) query = query.gte('date', from);
      if (to) query = query.lte('date', to);

      const { data: sessions, error } = await query;
      if (error) throw new AppError(error.message, 400);

      // Calculate metrics
      const totalMinutes = sessions?.reduce((sum, s) => sum + s.duration_minutes, 0) || 0;
      const totalSessions = sessions?.length || 0;
      const averageDuration = totalSessions > 0 ? Math.round(totalMinutes / totalSessions) : 0;

      // Get unique study days
      const uniqueDays = new Set(sessions?.map(s => s.date)).size;

      res.json({
        totalMinutes,
        totalHours: Math.round(totalMinutes / 60 * 10) / 10,
        totalSessions,
        averageDuration,
        studyDays: uniqueDays,
      });
    } catch (error) {
      throw error;
    }
  }
);

// GET /api/analytics/streak - Get current streak
analyticsRouter.get(
  '/streak',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { data, error } = await supabase
        .from('streaks')
        .select('*')
        .eq('user_id', req.userId!)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows
        throw new AppError(error.message, 400);
      }

      res.json(data || {
        current_streak: 0,
        longest_streak: 0,
        last_study_date: null,
      });
    } catch (error) {
      throw error;
    }
  }
);

// GET /api/analytics/time-distribution - Get study time by hour of day
analyticsRouter.get(
  '/time-distribution',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { data: sessions, error } = await supabase
        .from('sessions')
        .select('created_at, duration_minutes')
        .eq('user_id', req.userId!);

      if (error) throw new AppError(error.message, 400);

      // Group by hour
      const hourlyData: { [key: number]: number } = {};
      sessions?.forEach(session => {
        const hour = new Date(session.created_at).getHours();
        hourlyData[hour] = (hourlyData[hour] || 0) + session.duration_minutes;
      });

      // Convert to array format for charting
      const distribution = Array.from({ length: 24 }, (_, i) => ({
        hour: i,
        minutes: hourlyData[i] || 0,
      }));

      res.json(distribution);
    } catch (error) {
      throw error;
    }
  }
);

// GET /api/analytics/skills-breakdown - Get time spent per skill
analyticsRouter.get(
  '/skills-breakdown',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { data, error } = await supabase
        .from('sessions')
        .select('skill_id, duration_minutes, skills(title)')
        .eq('user_id', req.userId!);

      if (error) throw new AppError(error.message, 400);

      // Group by skill
      const skillMap: { [key: string]: { title: string; minutes: number } } = {};
      
      data?.forEach((session: any) => {
        const skillId = session.skill_id;
        const skillTitle = session.skills?.title || 'Unknown';
        
        if (!skillMap[skillId]) {
          skillMap[skillId] = { title: skillTitle, minutes: 0 };
        }
        skillMap[skillId].minutes += session.duration_minutes;
      });

      const breakdown = Object.values(skillMap).map(skill => ({
        name: skill.title,
        value: skill.minutes,
        hours: Math.round(skill.minutes / 60 * 10) / 10,
      }));

      res.json(breakdown);
    } catch (error) {
      throw error;
    }
  }
);

// GET /api/analytics/progress-timeline - Get study progress over time
analyticsRouter.get(
  '/progress-timeline',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const { data: sessions, error } = await supabase
        .from('sessions')
        .select('date, duration_minutes')
        .eq('user_id', req.userId!)
        .gte('date', startDate.toISOString().split('T')[0])
        .lte('date', endDate.toISOString().split('T')[0])
        .order('date', { ascending: true });

      if (error) throw new AppError(error.message, 400);

      // Group by date
      const dailyData: { [key: string]: number } = {};
      sessions?.forEach(session => {
        dailyData[session.date] = (dailyData[session.date] || 0) + session.duration_minutes;
      });

      // Fill in missing dates with 0
      const timeline = [];
      for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        timeline.push({
          date: dateStr,
          minutes: dailyData[dateStr] || 0,
          hours: Math.round((dailyData[dateStr] || 0) / 60 * 10) / 10,
        });
      }

      res.json(timeline);
    } catch (error) {
      throw error;
    }
  }
);

// GET /api/analytics/weekly-comparison - Compare planned vs actual study time
analyticsRouter.get(
  '/weekly-comparison',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Get timetable slots
      const { data: timetables, error: ttError } = await supabase
        .from('timetables')
        .select('id')
        .eq('user_id', req.userId!);

      if (ttError) throw new AppError(ttError.message, 400);

      const timetableIds = timetables?.map(tt => tt.id) || [];

      let plannedMinutes = 0;
      if (timetableIds.length > 0) {
        const { data: slots, error: slotsError } = await supabase
          .from('slots')
          .select('default_duration_minutes')
          .in('timetable_id', timetableIds);

        if (slotsError) throw new AppError(slotsError.message, 400);

        plannedMinutes = slots?.reduce((sum, slot) => {
          return sum + (slot.default_duration_minutes || 60);
        }, 0) || 0;

        // Multiply by number of weeks in the period (assume 1 week for now)
        plannedMinutes = plannedMinutes; // per week
      }

      // Get actual study time for last 7 days
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);

      const { data: sessions, error: sessionsError } = await supabase
        .from('sessions')
        .select('duration_minutes')
        .eq('user_id', req.userId!)
        .gte('date', weekAgo.toISOString().split('T')[0]);

      if (sessionsError) throw new AppError(sessionsError.message, 400);

      const actualMinutes = sessions?.reduce((sum, s) => sum + s.duration_minutes, 0) || 0;

      res.json({
        planned: {
          minutes: plannedMinutes,
          hours: Math.round(plannedMinutes / 60 * 10) / 10,
        },
        actual: {
          minutes: actualMinutes,
          hours: Math.round(actualMinutes / 60 * 10) / 10,
        },
        percentage: plannedMinutes > 0
          ? Math.round((actualMinutes / plannedMinutes) * 100)
          : 100,
      });
    } catch (error) {
      throw error;
    }
  }
);

