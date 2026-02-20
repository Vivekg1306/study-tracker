import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import { supabase } from '../lib/supabase';

const router = Router();

// Challenge definitions
const CHALLENGE_DEFINITIONS = [
  { id: 'study_30', title: 'Quick Study', description: 'Study for 30 minutes today', type: 'study_time', target: 30, xp: 25 },
  { id: 'study_60', title: 'Dedicated Learner', description: 'Study for 1 hour today', type: 'study_time', target: 60, xp: 50 },
  { id: 'study_120', title: 'Marathon Session', description: 'Study for 2 hours today', type: 'study_time', target: 120, xp: 100 },
  { id: 'sessions_2', title: 'Double Session', description: 'Complete 2 study sessions', type: 'sessions', target: 2, xp: 30 },
  { id: 'sessions_3', title: 'Triple Threat', description: 'Complete 3 study sessions', type: 'sessions', target: 3, xp: 50 },
  { id: 'flashcards_10', title: 'Card Shark', description: 'Review 10 flashcards', type: 'flashcards', target: 10, xp: 20 },
  { id: 'flashcards_25', title: 'Memory Master', description: 'Review 25 flashcards', type: 'flashcards', target: 25, xp: 40 },
  { id: 'streak_keep', title: 'Keep the Fire', description: 'Maintain your study streak', type: 'streak', target: 1, xp: 25 },
];

// Generate daily challenges based on date and user
function generateDailyChallenges(userId: string, date: string) {
  const seed = date + userId;
  const hash = seed.split('').reduce((a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0, 0);
  
  const indices = new Set<number>();
  let h = Math.abs(hash);
  
  while (indices.size < 3) {
    indices.add(h % CHALLENGE_DEFINITIONS.length);
    h = Math.floor(h / 10) + (h % 10) * 100000;
  }
  
  return Array.from(indices).map(i => CHALLENGE_DEFINITIONS[i]);
}

// Get today's challenges
router.get('/today', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const today = new Date().toISOString().split('T')[0];

    // Get existing challenges for today
    const { data: existingChallenges, error: fetchError } = await supabase
      .from('daily_challenges')
      .select('*')
      .eq('user_id', userId)
      .eq('challenge_date', today);

    if (fetchError) throw fetchError;

    // If no challenges exist for today, create them
    if (!existingChallenges || existingChallenges.length === 0) {
      const dailyChallenges = generateDailyChallenges(userId!, today);
      
      const challengesToInsert = dailyChallenges.map(c => ({
        user_id: userId,
        challenge_date: today,
        challenge_id: c.id,
        challenge_type: c.type,
        target_value: c.target,
        xp_reward: c.xp
      }));

      const { data: newChallenges, error: insertError } = await supabase
        .from('daily_challenges')
        .insert(challengesToInsert)
        .select();

      if (insertError) throw insertError;

      // Add metadata to response
      const enrichedChallenges = newChallenges.map(c => {
        const def = CHALLENGE_DEFINITIONS.find(d => d.id === c.challenge_id);
        return {
          ...c,
          title: def?.title,
          description: def?.description
        };
      });

      return res.json(enrichedChallenges);
    }

    // Get current progress for each challenge
    const enrichedChallenges = await Promise.all(existingChallenges.map(async (challenge) => {
      const def = CHALLENGE_DEFINITIONS.find(d => d.id === challenge.challenge_id);
      let currentValue = challenge.current_value;

      // Calculate current progress based on challenge type
      if (challenge.challenge_type === 'study_time') {
        const { data: sessions } = await supabase
          .from('sessions')
          .select('duration_minutes')
          .eq('user_id', userId)
          .eq('date', today);
        
        currentValue = sessions?.reduce((sum, s) => sum + (s.duration_minutes || 0), 0) || 0;
      } else if (challenge.challenge_type === 'sessions') {
        const { count } = await supabase
          .from('sessions')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('date', today);
        
        currentValue = count || 0;
      } else if (challenge.challenge_type === 'flashcards') {
        const { data: reviews } = await supabase
          .from('flashcard_reviews')
          .select('cards_reviewed')
          .eq('user_id', userId)
          .eq('review_date', today);
        
        currentValue = reviews?.reduce((sum, r) => sum + (r.cards_reviewed || 0), 0) || 0;
      } else if (challenge.challenge_type === 'streak') {
        const { data: streak } = await supabase
          .from('streaks')
          .select('current_streak')
          .eq('user_id', userId)
          .single();
        
        currentValue = streak?.current_streak || 0;
      }

      // Update current value in database
      if (currentValue !== challenge.current_value) {
        await supabase
          .from('daily_challenges')
          .update({ 
            current_value: currentValue,
            is_completed: currentValue >= challenge.target_value,
            completed_at: currentValue >= challenge.target_value ? new Date().toISOString() : null
          })
          .eq('id', challenge.id);
      }

      return {
        ...challenge,
        current_value: currentValue,
        is_completed: currentValue >= challenge.target_value,
        title: def?.title,
        description: def?.description
      };
    }));

    res.json(enrichedChallenges);
  } catch (error: any) {
    console.error('Error fetching daily challenges:', error);
    res.status(500).json({ error: error.message });
  }
});

// Claim XP for completed challenge
router.post('/:id/claim', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { id } = req.params;

    // Get the challenge
    const { data: challenge, error: fetchError } = await supabase
      .from('daily_challenges')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchError) throw fetchError;

    if (!challenge) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    if (!challenge.is_completed) {
      return res.status(400).json({ error: 'Challenge not completed yet' });
    }

    if (challenge.xp_claimed) {
      return res.status(400).json({ error: 'XP already claimed' });
    }

    // Award XP
    const { error: xpError } = await supabase.rpc('add_xp', {
      p_user_id: userId,
      p_amount: challenge.xp_reward,
      p_reason: `Daily challenge: ${challenge.challenge_id}`
    });

    if (xpError) {
      // If the function doesn't exist, try direct update
      const { data: progress, error: progressFetchError } = await supabase
        .from('user_progress')
        .select('xp')
        .eq('user_id', userId)
        .single();

      if (!progressFetchError && progress) {
        await supabase
          .from('user_progress')
          .update({ xp: progress.xp + challenge.xp_reward })
          .eq('user_id', userId);
      }
    }

    // Mark as claimed
    const { data: updated, error: updateError } = await supabase
      .from('daily_challenges')
      .update({
        xp_claimed: true,
        claimed_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (updateError) throw updateError;

    res.json({
      ...updated,
      xp_awarded: challenge.xp_reward
    });
  } catch (error: any) {
    console.error('Error claiming challenge XP:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get challenge history
router.get('/history', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId;
    const { limit = 30 } = req.query;

    const { data: challenges, error } = await supabase
      .from('daily_challenges')
      .select('*')
      .eq('user_id', userId)
      .order('challenge_date', { ascending: false })
      .limit(Number(limit));

    if (error) throw error;

    // Group by date
    const grouped = challenges.reduce((acc: any, challenge) => {
      const date = challenge.challenge_date;
      if (!acc[date]) {
        acc[date] = [];
      }
      
      const def = CHALLENGE_DEFINITIONS.find(d => d.id === challenge.challenge_id);
      acc[date].push({
        ...challenge,
        title: def?.title,
        description: def?.description
      });
      
      return acc;
    }, {});

    res.json(grouped);
  } catch (error: any) {
    console.error('Error fetching challenge history:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

