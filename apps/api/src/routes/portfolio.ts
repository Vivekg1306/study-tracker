import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

const router = Router();

// ========================================
// GET /api/portfolio/data - Get portfolio data
// ========================================

router.get('/data', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // 1. Get user profile
    const { data: userProfile } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    // 2. Get all skills with progress
    const { data: skills } = await supabase
      .from('skills')
      .select(`
        id,
        title,
        description,
        created_at,
        topics (
          id,
          title,
          completed_at
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    // 3. Get all sessions for total hours
    const { data: sessions } = await supabase
      .from('sessions')
      .select('duration_minutes, date, skill_id')
      .eq('user_id', userId);

    const totalHours = sessions
      ? sessions.reduce((sum, s) => sum + (s.duration_minutes || 0), 0) / 60
      : 0;

    // 4. Get user progress (XP, streak)
    const { data: userProgress } = await supabase
      .from('user_progress')
      .select('*')
      .eq('user_id', userId)
      .single();

    // 5. Get achievements
    const { data: achievements } = await supabase
      .from('achievements')
      .select(`
        id,
        title,
        description,
        icon,
        user_achievements!inner(earned_at)
      `)
      .eq('user_achievements.user_id', userId);

    // 6. Get quiz attempts for average score
    const { data: quizAttempts } = await supabase
      .from('quiz_attempts')
      .select('score, total_questions')
      .eq('user_id', userId);

    const averageQuizScore = quizAttempts && quizAttempts.length > 0
      ? quizAttempts.reduce((sum, q) => sum + (q.score / q.total_questions * 100), 0) / quizAttempts.length
      : 0;

    // 7. Calculate skills progress
    const skillsData = skills?.map((skill: any) => {
      const topics = skill.topics || [];
      const completedTopics = topics.filter((t: any) => t.completed_at).length;
      const progress = topics.length > 0 ? (completedTopics / topics.length) * 100 : 0;
      
      const skillSessions = sessions?.filter((s: any) => s.skill_id === skill.id) || [];
      const hoursSpent = skillSessions.reduce((sum, s) => sum + (s.duration_minutes || 0), 0) / 60;

      const firstSession = skillSessions.sort((a, b) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
      )[0];
      const lastCompletedTopic = topics
        .filter((t: any) => t.completed_at)
        .sort((a: any, b: any) => 
          new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime()
        )[0];

      return {
        title: skill.title,
        description: skill.description,
        progress: Math.round(progress),
        hoursSpent: Math.round(hoursSpent * 10) / 10,
        topicsCompleted: completedTopics,
        topicsTotal: topics.length,
        startDate: firstSession?.date || skill.created_at,
        completionDate: progress === 100 ? lastCompletedTopic?.completed_at : null,
      };
    }) || [];

    // 8. Get top quiz scores
    const topQuizScores = quizAttempts
      ?.map((q: any) => ({
        score: Math.round((q.score / q.total_questions) * 100),
        date: q.created_at,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5) || [];

    // 9. Build portfolio data
    const portfolioData = {
      user: {
        name: userProfile?.full_name || userProfile?.display_name || req.user?.email || 'Student',
        email: req.user?.email,
        bio: userProfile?.bio,
        location: userProfile?.location,
        avatar_url: userProfile?.avatar_url,
      },
      summary: {
        totalHours: Math.round(totalHours * 10) / 10,
        skillsCompleted: skillsData.filter((s: any) => s.progress === 100).length,
        skillsTotal: skillsData.length,
        topicsCompleted: skillsData.reduce((sum: number, s: any) => sum + s.topicsCompleted, 0),
        topicsTotal: skillsData.reduce((sum: number, s: any) => sum + s.topicsTotal, 0),
        averageQuizScore: Math.round(averageQuizScore),
        currentStreak: userProgress?.current_streak || 0,
        totalXP: userProgress?.total_xp || 0,
        achievementsEarned: achievements?.length || 0,
      },
      skills: skillsData,
      achievements: achievements?.map((a: any) => ({
        title: a.title,
        description: a.description,
        icon: a.icon,
        earnedDate: a.user_achievements[0]?.earned_at,
      })) || [],
      topQuizScores,
      generatedAt: new Date().toISOString(),
    };

    res.json(portfolioData);
  } catch (error: any) {
    console.error('Get portfolio data error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========================================
// POST /api/portfolio/snapshot - Create snapshot
// ========================================

router.post('/snapshot', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get current portfolio data
    const portfolioResponse = await fetch(`${req.protocol}://${req.get('host')}/api/portfolio/data`, {
      headers: {
        Authorization: req.headers.authorization || '',
      },
    });
    
    const portfolioData = await portfolioResponse.json();

    // Save snapshot
    const { data, error } = await supabase
      .from('portfolio_snapshots')
      .insert([
        {
          user_id: userId,
          snapshot_date: new Date().toISOString().split('T')[0],
          total_hours: portfolioData.summary.totalHours,
          skills_completed: portfolioData.summary.skillsCompleted,
          topics_completed: portfolioData.summary.topicsCompleted,
          average_quiz_score: portfolioData.summary.averageQuizScore,
          current_streak: portfolioData.summary.currentStreak,
          total_xp: portfolioData.summary.totalXP,
          achievements_earned: portfolioData.summary.achievementsEarned,
          data: portfolioData,
        },
      ])
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, snapshot: data });
  } catch (error: any) {
    console.error('Create snapshot error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========================================
// GET /api/portfolio/snapshots - Get snapshots
// ========================================

router.get('/snapshots', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { data, error } = await supabase
      .from('portfolio_snapshots')
      .select('*')
      .eq('user_id', userId)
      .order('snapshot_date', { ascending: false })
      .limit(10);

    if (error) throw error;

    res.json(data || []);
  } catch (error: any) {
    console.error('Get snapshots error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

