import { supabase } from '../lib/supabase.js';

interface Suggestion {
  type: 'review' | 'continue' | 'new' | 'timing' | 'weak_area';
  priority: 'high' | 'medium' | 'low';
  message: string;
  skillId?: string;
  topicId?: string;
  actionUrl?: string;
  relevanceScore?: number;
}

interface StudyPattern {
  bestTimeOfDay: number; // 0-23
  averageSessionLength: number; // minutes
  mostProductiveDay: string;
  preferredTopics: string[];
  learningSpeed: 'fast' | 'medium' | 'slow';
}

//===========================================
// MAIN SUGGESTION GENERATOR
// ========================================

export async function getStudySuggestions(userId: string): Promise<Suggestion[]> {
  const suggestions: Suggestion[] = [];

  // 1. Check for neglected topics (>5 days)
  const neglectedTopics = await getNeglectedTopics(userId, 5);
  neglectedTopics.forEach((topic) => {
    suggestions.push({
      type: 'review',
      priority: topic.daysSince > 14 ? 'high' : 'medium',
      message: `You haven't studied "${topic.title}" for ${topic.daysSince} days. Want to review?`,
      topicId: topic.id,
      skillId: topic.skill_id,
      actionUrl: `/skills/${topic.skill_id}`,
      relevanceScore: Math.min(topic.daysSince / 30, 1),
    });
  });

  // 2. Check study time patterns
  const patterns = await analyzeStudyPatterns(userId);
  if (patterns) {
    const now = new Date().getHours();
    
    if (patterns.bestTimeOfDay && Math.abs(now - patterns.bestTimeOfDay) > 4) {
      suggestions.push({
        type: 'timing',
        priority: 'low',
        message: `You seem to study best around ${formatHour(patterns.bestTimeOfDay)}. Consider adjusting your schedule!`,
        relevanceScore: 0.6,
      });
    }
  }

  // 3. Check incomplete roadmaps
  const incompleteRoadmaps = await getIncompleteRoadmaps(userId);
  if (incompleteRoadmaps.length > 0) {
    const roadmap = incompleteRoadmaps[0];
    suggestions.push({
      type: 'continue',
      priority: 'high',
      message: `You're ${roadmap.completionRate.toFixed(0)}% through "${roadmap.skillTitle}". Keep going!`,
      topicId: roadmap.nextTopicId,
      skillId: roadmap.skillId,
      actionUrl: `/skills/${roadmap.skillId}`,
      relevanceScore: roadmap.completionRate / 100,
    });
  }

  // 4. Check weak quiz areas
  const weakAreas = await getWeakQuizAreas(userId);
  if (weakAreas.length > 0) {
    const weak = weakAreas[0];
    suggestions.push({
      type: 'weak_area',
      priority: 'high',
      message: `Your quiz scores for "${weak.topicTitle}" are low (${weak.avgScore.toFixed(0)}%). Review and retake?`,
      topicId: weak.topicId,
      skillId: weak.skillId,
      actionUrl: `/skills/${weak.skillId}/quiz`,
      relevanceScore: (100 - weak.avgScore) / 100,
    });
  }

  // 5. Check study streak
  const streak = await getStudyStreak(userId);
  if (streak) {
    const daysSinceLastStudy = Math.floor(
      (Date.now() - new Date(streak.lastStudyDate).getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysSinceLastStudy === 0 && streak.currentStreak > 0) {
      // Already studied today
    } else if (daysSinceLastStudy === 1) {
      suggestions.push({
        type: 'review',
        priority: 'high',
        message: `Don't break your ${streak.currentStreak}-day streak! 🔥 Study something today.`,
        relevanceScore: 1,
      });
    } else if (daysSinceLastStudy > 1 && streak.currentStreak > 5) {
      suggestions.push({
        type: 'new',
        priority: 'medium',
        message: `Your ${streak.currentStreak}-day streak was broken. Start a new one today!`,
        relevanceScore: 0.8,
      });
    }
  }

  // 6. Check for topics ready for review (flashcards due)
  const dueFlashcards = await getDueFlashcardsCount(userId);
  if (dueFlashcards > 0) {
    suggestions.push({
      type: 'review',
      priority: 'medium',
      message: `You have ${dueFlashcards} flashcards due for review. Spaced repetition works!`,
      actionUrl: `/flashcards`,
      relevanceScore: Math.min(dueFlashcards / 20, 1),
    });
  }

  // Sort by priority and relevance
  return suggestions.sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
    
    if (priorityDiff !== 0) return priorityDiff;
    
    return (b.relevanceScore || 0) - (a.relevanceScore || 0);
  });
}

// ========================================
// HELPER FUNCTIONS
// ========================================

async function getNeglectedTopics(
  userId: string,
  minDays: number
): Promise<Array<{ id: string; skill_id: string; title: string; daysSince: number }>> {
  const { data, error } = await supabase.rpc('get_neglected_topics', {
    p_user_id: userId,
    p_min_days: minDays,
  });

  if (error) {
    // Fallback query
    const result = await supabase
      .from('topics')
      .select(`
        id,
        title,
        skill_id,
        sessions (date)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (result.error) return [];

    const neglected = result.data
      ?.filter((topic: any) => {
        if (!topic.sessions || topic.sessions.length === 0) return false;
        const lastSession = new Date(topic.sessions[0].date);
        const daysSince = Math.floor((Date.now() - lastSession.getTime()) / (1000 * 60 * 60 * 24));
        return daysSince >= minDays;
      })
      .map((topic: any) => {
        const lastSession = new Date(topic.sessions[0].date);
        return {
          id: topic.id,
          skill_id: topic.skill_id,
          title: topic.title,
          daysSince: Math.floor((Date.now() - lastSession.getTime()) / (1000 * 60 * 60 * 24)),
        };
      });

    return neglected || [];
  }

  return data || [];
}

async function analyzeStudyPatterns(userId: string): Promise<StudyPattern | null> {
  const { data: sessions } = await supabase
    .from('sessions')
    .select('date, duration_minutes')
    .eq('user_id', userId)
    .order('date', { ascending: false })
    .limit(100);

  if (!sessions || sessions.length < 5) return null;

  // Group by hour of day
  const hourCounts = new Map<number, number>();
  const hourDurations = new Map<number, number>();

  sessions.forEach((session) => {
    const hour = new Date(session.date).getHours();
    hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1);
    hourDurations.set(hour, (hourDurations.get(hour) || 0) + session.duration_minutes);
  });

  // Find best time (most sessions + longest total duration)
  let bestHour = 0;
  let bestScore = 0;

  hourCounts.forEach((count, hour) => {
    const duration = hourDurations.get(hour) || 0;
    const score = count * 10 + duration;

    if (score > bestScore) {
      bestScore = score;
      bestHour = hour;
    }
  });

  // Calculate average session length
  const totalDuration = sessions.reduce((sum, s) => sum + s.duration_minutes, 0);
  const averageSessionLength = totalDuration / sessions.length;

  // Find most productive day
  const dayCounts = new Map<string, number>();
  sessions.forEach((session) => {
    const day = new Date(session.date).toLocaleDateString('en-US', { weekday: 'long' });
    dayCounts.set(day, (dayCounts.get(day) || 0) + 1);
  });

  let mostProductiveDay = 'Monday';
  let maxCount = 0;
  dayCounts.forEach((count, day) => {
    if (count > maxCount) {
      maxCount = count;
      mostProductiveDay = day;
    }
  });

  return {
    bestTimeOfDay: bestHour,
    averageSessionLength,
    mostProductiveDay,
    preferredTopics: [],
    learningSpeed: averageSessionLength > 60 ? 'fast' : averageSessionLength > 30 ? 'medium' : 'slow',
  };
}

async function getIncompleteRoadmaps(
  userId: string
): Promise<
  Array<{
    skillId: string;
    skillTitle: string;
    completionRate: number;
    nextTopicId: string;
  }>
> {
  const { data: skills } = await supabase
    .from('skills')
    .select(`
      id,
      title,
      topics (id, status, order_index)
    `)
    .eq('user_id', userId);

  if (!skills) return [];

  const incomplete = skills
    .filter((skill: any) => {
      if (!skill.topics || skill.topics.length === 0) return false;
      const completed = skill.topics.filter((t: any) => t.status === 'completed').length;
      return completed < skill.topics.length && completed > 0;
    })
    .map((skill: any) => {
      const completed = skill.topics.filter((t: any) => t.status === 'completed').length;
      const completionRate = (completed / skill.topics.length) * 100;
      const nextTopic = skill.topics
        .filter((t: any) => t.status !== 'completed')
        .sort((a: any, b: any) => a.order_index - b.order_index)[0];

      return {
        skillId: skill.id,
        skillTitle: skill.title,
        completionRate,
        nextTopicId: nextTopic?.id,
      };
    })
    .sort((a, b) => b.completionRate - a.completionRate);

  return incomplete;
}

async function getWeakQuizAreas(
  userId: string
): Promise<Array<{ topicId: string; skillId: string; topicTitle: string; avgScore: number }>> {
  const { data } = await supabase
    .from('quiz_attempts')
    .select(`
      topic_id,
      score,
      total_questions,
      topics (id, title, skill_id)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (!data) return [];

  // Group by topic and calculate average score
  const scoreMap = new Map<string, { scores: number[]; topic: any }>();

  data.forEach((attempt: any) => {
    if (!attempt.topics) return;

    const percentage = (attempt.score / attempt.total_questions) * 100;

    if (!scoreMap.has(attempt.topic_id)) {
      scoreMap.set(attempt.topic_id, {
        scores: [],
        topic: attempt.topics,
      });
    }

    scoreMap.get(attempt.topic_id)!.scores.push(percentage);
  });

  // Convert to array and filter weak areas (< 70%)
  const weakAreas: any[] = [];

  scoreMap.forEach((value, topicId) => {
    const avgScore = value.scores.reduce((a, b) => a + b, 0) / value.scores.length;

    if (avgScore < 70) {
      weakAreas.push({
        topicId,
        skillId: value.topic.skill_id,
        topicTitle: value.topic.title,
        avgScore,
      });
    }
  });

  return weakAreas.sort((a, b) => a.avgScore - b.avgScore);
}

async function getStudyStreak(userId: string): Promise<{
  currentStreak: number;
  lastStudyDate: string;
} | null> {
  const { data } = await supabase
    .from('streaks')
    .select('current_streak, last_study_date')
    .eq('user_id', userId)
    .single();

  return data || null;
}

async function getDueFlashcardsCount(userId: string): Promise<number> {
  const { count } = await supabase
    .from('flashcards')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .lte('next_review', new Date().toISOString());

  return count || 0;
}

function formatHour(hour: number): string {
  if (hour === 0) return '12 AM';
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return '12 PM';
  return `${hour - 12} PM`;
}

// ========================================
// SAVE SUGGESTIONS TO DATABASE
// ========================================

export async function saveSuggestions(userId: string, suggestions: Suggestion[]): Promise<void> {
  const records = suggestions.map((s) => ({
    user_id: userId,
    suggestion_type: s.type,
    priority: s.priority,
    message: s.message,
    skill_id: s.skillId,
    topic_id: s.topicId,
    action_url: s.actionUrl,
    relevance_score: s.relevanceScore,
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
  }));

  await supabase.from('study_suggestions').insert(records);
}

export async function markSuggestionActedOn(suggestionId: string): Promise<void> {
  await supabase
    .from('study_suggestions')
    .update({
      action_taken: true,
      acted_at: new Date().toISOString(),
    })
    .eq('id', suggestionId);
}

export async function dismissSuggestion(suggestionId: string): Promise<void> {
  await supabase
    .from('study_suggestions')
    .update({ dismissed: true })
    .eq('id', suggestionId);
}

