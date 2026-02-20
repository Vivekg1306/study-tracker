import { supabase } from '../lib/supabase.js';

export interface SkillProgress {
  minutesSpent: number;
  estMinutesTotal: number;
  percentComplete: number;
  remainingMinutes: number;
  etaDays: number | null;
}

export async function computeSkillProgress(
  userId: string,
  skillId: string,
  targetMinutesPerDay: number = 60
): Promise<SkillProgress> {
  // Get all roadmaps for this skill
  const { data: roadmaps, error: roadmapsError } = await supabase
    .from('roadmaps')
    .select('id')
    .eq('skill_id', skillId);

  if (roadmapsError) throw roadmapsError;

  const roadmapIds = roadmaps?.map((r) => r.id) || [];

  // Get all topics with estimates
  let topicEstTotal = 0;
  let completedTopicsCount = 0;
  let totalTopicsCount = 0;

  if (roadmapIds.length > 0) {
    const { data: topics, error: topicsError } = await supabase
      .from('topics')
      .select('est_minutes, completed_at')
      .in('roadmap_id', roadmapIds);

    if (topicsError) throw topicsError;

    if (topics) {
      totalTopicsCount = topics.length;
      topicEstTotal = topics.reduce((sum, t) => sum + (t.est_minutes || 0), 0);
      completedTopicsCount = topics.filter((t) => t.completed_at).length;
    }
  }

  // Get total minutes spent on this skill
  const { data: sessions, error: sessionsError } = await supabase
    .from('sessions')
    .select('duration_minutes')
    .eq('user_id', userId)
    .eq('skill_id', skillId);

  if (sessionsError) throw sessionsError;

  const minutesSpent = sessions?.reduce((sum, s) => sum + s.duration_minutes, 0) || 0;

  // Calculate percent complete
  let percentComplete = 0;
  if (topicEstTotal > 0) {
    percentComplete = Math.round((minutesSpent / topicEstTotal) * 100);
  } else if (totalTopicsCount > 0) {
    percentComplete = Math.round((completedTopicsCount / totalTopicsCount) * 100);
  }

  // Ensure percent doesn't exceed 100
  percentComplete = Math.min(percentComplete, 100);

  // Calculate remaining and ETA
  const remainingMinutes = Math.max(0, topicEstTotal - minutesSpent);
  const etaDays =
    targetMinutesPerDay > 0 && remainingMinutes > 0
      ? Math.ceil(remainingMinutes / targetMinutesPerDay)
      : null;

  return {
    minutesSpent,
    estMinutesTotal: topicEstTotal,
    percentComplete,
    remainingMinutes,
    etaDays,
  };
}


