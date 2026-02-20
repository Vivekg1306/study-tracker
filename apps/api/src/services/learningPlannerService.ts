import { supabase } from '../lib/supabase.js';
import * as aiService from './aiService.js';

interface LearningGoal {
  subject: string;
  days: number;
  hoursPerDay: number;
  currentLevel: 'beginner' | 'intermediate' | 'advanced';
  preferences?: {
    focusAreas?: string[];
    learningStyle?: string;
  };
}

interface GeneratedPlan {
  roadmap: {
    title: string;
    description: string;
    topics: Array<{
      title: string;
      description: string;
      estimatedHours: number;
      order: number;
      resources: string[];
      subtopics: string[];
    }>;
  };
  schedule: Array<{
    day: number;
    date: string;
    topics: string[];
    hoursAllocated: number;
    focus: string;
  }>;
  tips: string[];
}

// ========================================
// CREATE LEARNING PLAN
// ========================================

export async function createLearningPlan(
  userId: string,
  goal: LearningGoal
): Promise<{ planId: string; plan: GeneratedPlan; skillId: string }> {
  // 1. Generate plan using AI
  const plan = await aiService.generateLearningPlan(
    userId,
    goal.subject,
    goal.days,
    goal.hoursPerDay,
    goal.currentLevel
  );

  // 2. Create skill for this learning plan
  const { data: skill, error: skillError } = await supabase
    .from('skills')
    .insert([
      {
        user_id: userId,
        title: goal.subject,
        description: plan.roadmap.description,
      },
    ])
    .select()
    .single();

  if (skillError) throw skillError;

  // 3. Save learning plan to database
  const { data: learningPlan, error: planError } = await supabase
    .from('learning_plans')
    .insert([
      {
        user_id: userId,
        skill_id: skill.id,
        goal_description: `Learn ${goal.subject} in ${goal.days} days`,
        target_days: goal.days,
        hours_per_day: goal.hoursPerDay,
        generated_plan: plan,
        status: 'active',
      },
    ])
    .select()
    .single();

  if (planError) throw planError;

  // 4. Create roadmap with topics
  const { data: roadmap, error: roadmapError } = await supabase
    .from('roadmaps')
    .insert([
      {
        skill_id: skill.id,
        user_id: userId,
        title: plan.roadmap.title,
      },
    ])
    .select()
    .single();

  if (roadmapError) throw roadmapError;

  // 5. Create topics for each item in the plan
  const topicRecords = plan.roadmap.topics.map((topic, index) => ({
    roadmap_id: roadmap.id,
    skill_id: skill.id,
    user_id: userId,
    title: topic.title,
    description: topic.description,
    order_index: topic.order || index + 1,
    estimated_hours: topic.estimatedHours,
    status: 'not_started' as const,
  }));

  const { error: topicsError } = await supabase.from('topics').insert(topicRecords);

  if (topicsError) throw topicsError;

  return {
    planId: learningPlan.id,
    plan,
    skillId: skill.id,
  };
}

// ========================================
// GET LEARNING PLAN
// ========================================

export async function getLearningPlan(
  userId: string,
  planId: string
): Promise<any> {
  const { data, error } = await supabase
    .from('learning_plans')
    .select(`
      *,
      skills (
        id,
        title,
        description,
        topics (id, title, status, order_index, estimated_hours)
      )
    `)
    .eq('id', planId)
    .eq('user_id', userId)
    .single();

  if (error) throw error;

  // Calculate progress
  const topics = data.skills.topics || [];
  const completed = topics.filter((t: any) => t.status === 'completed').length;
  const completionPercentage = topics.length > 0 ? (completed / topics.length) * 100 : 0;

  return {
    ...data,
    completionPercentage,
    totalTopics: topics.length,
    completedTopics: completed,
  };
}

// ========================================
// GET USER'S LEARNING PLANS
// ========================================

export async function getUserLearningPlans(
  userId: string,
  status?: string
): Promise<any[]> {
  let query = supabase
    .from('learning_plans')
    .select(`
      *,
      skills (id, title, description)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (status) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;

  if (error) throw error;

  return data || [];
}

// ========================================
// UPDATE PLAN PROGRESS
// ========================================

export async function updatePlanProgress(
  userId: string,
  planId: string
): Promise<void> {
  // Get the plan and calculate progress
  const plan = await getLearningPlan(userId, planId);

  // Update completion percentage
  await supabase
    .from('learning_plans')
    .update({
      completion_percentage: plan.completionPercentage,
      status: plan.completionPercentage === 100 ? 'completed' : 'active',
      completed_at: plan.completionPercentage === 100 ? new Date().toISOString() : null,
    })
    .eq('id', planId)
    .eq('user_id', userId);
}

// ========================================
// PAUSE/RESUME/ABANDON PLAN
// ========================================

export async function updatePlanStatus(
  userId: string,
  planId: string,
  status: 'active' | 'paused' | 'abandoned' | 'completed'
): Promise<void> {
  await supabase
    .from('learning_plans')
    .update({ status })
    .eq('id', planId)
    .eq('user_id', userId);
}

// ========================================
// GET TODAY'S SCHEDULE FROM PLAN
// ========================================

export async function getTodaySchedule(
  userId: string,
  planId: string
): Promise<any> {
  const plan = await getLearningPlan(userId, planId);
  
  if (!plan || !plan.generated_plan) return null;

  // Calculate which day of the plan we're on
  const startDate = new Date(plan.started_at);
  const today = new Date();
  const dayNumber = Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  // Find today's schedule
  const schedule = plan.generated_plan.schedule?.find((s: any) => s.day === dayNumber);

  if (!schedule) return null;

  // Get the actual topics from the database
  const topicTitles = schedule.topics || [];
  const { data: topics } = await supabase
    .from('topics')
    .select('*')
    .eq('skill_id', plan.skill_id)
    .in('title', topicTitles);

  return {
    ...schedule,
    topicDetails: topics || [],
    planDay: dayNumber,
    totalDays: plan.target_days,
  };
}

// ========================================
// GENERATE PROGRESS REPORT
// ========================================

export async function generateProgressReport(
  userId: string,
  planId: string
): Promise<any> {
  const plan = await getLearningPlan(userId, planId);
  
  if (!plan) throw new Error('Plan not found');

  const startDate = new Date(plan.started_at);
  const today = new Date();
  const daysElapsed = Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const daysRemaining = plan.target_days - daysElapsed;

  // Get sessions for this skill
  const { data: sessions } = await supabase
    .from('sessions')
    .select('duration_minutes, date')
    .eq('user_id', userId)
    .eq('skill_id', plan.skill_id)
    .gte('date', plan.started_at);

  const totalStudyTime = sessions?.reduce((sum, s) => sum + s.duration_minutes, 0) || 0;
  const averageDaily = daysElapsed > 0 ? totalStudyTime / 60 / daysElapsed : 0;
  const targetDaily = plan.hours_per_day;

  const onTrack = averageDaily >= targetDaily * 0.8; // 80% of target is "on track"

  return {
    planTitle: plan.skills.title,
    daysElapsed,
    daysRemaining,
    completionPercentage: plan.completionPercentage,
    totalStudyHours: totalStudyTime / 60,
    averageDailyHours: averageDaily,
    targetDailyHours: targetDaily,
    onTrack,
    status: plan.status,
    completedTopics: plan.completedTopics,
    totalTopics: plan.totalTopics,
  };
}

