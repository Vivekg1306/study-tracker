import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase.js';
import { AppError } from '../middleware/errorHandler.js';

export const gamificationRouter = Router();

// Helper function to calculate level from XP
function calculateLevel(xp: number): number {
  return Math.floor(Math.sqrt(xp / 100)) + 1;
}

// Helper function to get XP needed for next level
function xpForNextLevel(currentLevel: number): number {
  return Math.pow(currentLevel, 2) * 100;
}

// GET /api/gamification/progress - Get user's XP and level
gamificationRouter.get(
  '/progress',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { data, error } = await supabase
        .from('user_progress')
        .select('*')
        .eq('user_id', req.userId!)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw new AppError(error.message, 400);
      }

      const progress = data || {
        total_xp: 0,
        level: 1,
      };

      const level = calculateLevel(progress.total_xp);
      const xpForNext = xpForNextLevel(level);
      const xpForCurrent = xpForNextLevel(level - 1);
      const xpInCurrentLevel = progress.total_xp - xpForCurrent;
      const xpNeededForNext = xpForNext - xpForCurrent;

      res.json({
        totalXp: progress.total_xp,
        level,
        xpInCurrentLevel,
        xpNeededForNext,
        percentToNext: Math.round((xpInCurrentLevel / xpNeededForNext) * 100),
      });
    } catch (error) {
      throw error;
    }
  }
);

// POST /api/gamification/xp/add - Add XP to user (internal use)
gamificationRouter.post(
  '/xp/add',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const { amount, reason } = req.body;

      if (!amount || amount <= 0) {
        res.status(400).json({ error: 'Invalid XP amount' });
        return;
      }

      // Get or create user progress
      const { data: existing, error: fetchError } = await supabase
        .from('user_progress')
        .select('*')
        .eq('user_id', req.userId!)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') {
        throw new AppError(fetchError.message, 400);
      }

      const currentXp = existing?.total_xp || 0;
      const newXp = currentXp + amount;
      const newLevel = calculateLevel(newXp);

      const { data, error } = await supabase
        .from('user_progress')
        .upsert({
          user_id: req.userId!,
          total_xp: newXp,
          level: newLevel,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id',
        })
        .select()
        .single();

      if (error) throw new AppError(error.message, 400);

      res.json({
        ...data,
        xpAdded: amount,
        reason,
        leveledUp: existing && newLevel > existing.level,
      });
    } catch (error) {
      throw error;
    }
  }
);

// GET /api/gamification/achievements - Get all available achievements
gamificationRouter.get(
  '/achievements',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      // Get all achievements
      const { data: achievements, error: achError } = await supabase
        .from('achievements')
        .select('*')
        .order('xp_reward', { ascending: true });

      if (achError) throw new AppError(achError.message, 400);

      // Get user's earned achievements
      const { data: userAchievements, error: userAchError } = await supabase
        .from('user_achievements')
        .select('achievement_id, earned_at')
        .eq('user_id', req.userId!);

      if (userAchError) throw new AppError(userAchError.message, 400);

      const earnedIds = new Set(userAchievements?.map(ua => ua.achievement_id) || []);
      const earnedDates: { [key: string]: string } = {};
      userAchievements?.forEach(ua => {
        earnedDates[ua.achievement_id] = ua.earned_at;
      });

      // Combine data
      const result = achievements?.map(ach => ({
        ...ach,
        earned: earnedIds.has(ach.id),
        earnedAt: earnedDates[ach.id] || null,
      }));

      res.json(result || []);
    } catch (error) {
      throw error;
    }
  }
);

// POST /api/gamification/achievements/check - Check and award achievements
gamificationRouter.post(
  '/achievements/check',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const newAchievements = [];

      // Get user stats
      const { data: sessions } = await supabase
        .from('sessions')
        .select('date, duration_minutes, created_at')
        .eq('user_id', req.userId!);

      const { data: topics } = await supabase
        .from('topics')
        .select('completed_at, roadmaps!inner(skills!inner(user_id))')
        .eq('roadmaps.skills.user_id', req.userId!)
        .not('completed_at', 'is', null);

      const { data: quizAttempts } = await supabase
        .from('quiz_attempts')
        .select('score, total_questions')
        .eq('user_id', req.userId!);

      const { data: streak } = await supabase
        .from('streaks')
        .select('current_streak')
        .eq('user_id', req.userId!)
        .single();

      const { data: userProgress } = await supabase
        .from('user_progress')
        .select('level')
        .eq('user_id', req.userId!)
        .single();

      // Get all achievements
      const { data: achievements } = await supabase
        .from('achievements')
        .select('*');

      // Get already earned achievements
      const { data: earned } = await supabase
        .from('user_achievements')
        .select('achievement_id')
        .eq('user_id', req.userId!);

      const earnedIds = new Set(earned?.map(e => e.achievement_id) || []);

      // Check each achievement
      for (const achievement of achievements || []) {
        if (earnedIds.has(achievement.id)) continue;

        const condition = achievement.condition as any;
        let qualified = false;

        switch (condition.type) {
          case 'topics_completed':
            qualified = (topics?.length || 0) >= condition.value;
            break;
          
          case 'streak':
            qualified = (streak?.current_streak || 0) >= condition.value;
            break;
          
          case 'early_study':
            qualified = sessions?.some(s => {
              const hour = new Date(s.created_at).getHours();
              return hour < 9;
            }) || false;
            break;
          
          case 'daily_minutes':
            const dailyTotals: { [key: string]: number } = {};
            sessions?.forEach(s => {
              dailyTotals[s.date] = (dailyTotals[s.date] || 0) + s.duration_minutes;
            });
            qualified = Object.values(dailyTotals).some(total => total >= condition.value);
            break;
          
          case 'level':
            qualified = (userProgress?.level || 1) >= condition.value;
            break;
          
          case 'quiz_perfect':
            qualified = quizAttempts?.some(qa => qa.score === qa.total_questions) || false;
            break;
          
          case 'quizzes_completed':
            qualified = (quizAttempts?.length || 0) >= condition.value;
            break;
        }

        if (qualified) {
          // Award achievement
          const { error: insertError } = await supabase
            .from('user_achievements')
            .insert({
              user_id: req.userId!,
              achievement_id: achievement.id,
            });

          if (!insertError) {
            // Award XP
            if (achievement.xp_reward > 0) {
              await supabase.rpc('add_xp', {
                p_user_id: req.userId!,
                p_amount: achievement.xp_reward,
              });
            }

            newAchievements.push(achievement);
          }
        }
      }

      res.json({
        newAchievements,
        message: newAchievements.length > 0
          ? `Congratulations! You earned ${newAchievements.length} new achievement(s)!`
          : 'No new achievements',
      });
    } catch (error) {
      throw error;
    }
  }
);

// GET /api/gamification/leaderboard - Get top users (optional)
gamificationRouter.get(
  '/leaderboard',
  authenticateToken,
  async (req: AuthRequest, res: Response) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;

      const { data, error } = await supabase
        .from('user_progress')
        .select('user_id, total_xp, level')
        .order('total_xp', { ascending: false })
        .limit(limit);

      if (error) throw new AppError(error.message, 400);

      // Note: In production, you'd join with user profiles to get names
      res.json(data || []);
    } catch (error) {
      throw error;
    }
  }
);

