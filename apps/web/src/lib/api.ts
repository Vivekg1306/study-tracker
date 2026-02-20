import { supabase } from './supabase';

const API_BASE_URL = '/api';

async function getAuthToken(): Promise<string> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token || '';
}

async function fetchAPI(endpoint: string, options: RequestInit = {}) {
  const token = await getAuthToken();

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }

  return response.json();
}

// Skills
export const api = {
  // Skills
  async createSkill(data: { title: string; description?: string }) {
    return fetchAPI('/skills', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getSkills() {
    return fetchAPI('/skills');
  },

  async getSkill(id: string) {
    return fetchAPI(`/skills/${id}`);
  },

  async getSkillTopics(skillId: string) {
    return fetchAPI(`/skills/${skillId}/topics`);
  },

  async getSkillProgress(skillId: string, targetMinutesPerDay = 60) {
    return fetchAPI(`/skills/${skillId}/progress?target_minutes_per_day=${targetMinutesPerDay}`);
  },

  async getSkillSessions(skillId: string, from?: string, to?: string) {
    const params = new URLSearchParams();
    if (from) params.append('from', from);
    if (to) params.append('to', to);
    return fetchAPI(`/skills/${skillId}/sessions?${params.toString()}`);
  },

  async exportSkillSessions(skillId: string, from?: string, to?: string) {
    const token = await getAuthToken();
    const params = new URLSearchParams();
    if (from) params.append('from', from);
    if (to) params.append('to', to);
    
    const response = await fetch(`${API_BASE_URL}/skills/${skillId}/export?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Export failed');
    }

    // Trigger download
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sessions_${skillId}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  },

  // Roadmaps
  async createRoadmap(skillId: string, data: { title?: string }) {
    return fetchAPI(`/skills/${skillId}/roadmaps`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async createTopic(roadmapId: string, data: {
    parentTopicId?: string | null;
    title: string;
    est_minutes?: number;
    order_index?: number;
  }) {
    return fetchAPI(`/roadmaps/${roadmapId}/topics`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Topics
  async completeTopic(topicId: string, data: {
    date?: string;
    duration_minutes?: number;
    note?: string;
  }) {
    return fetchAPI(`/topics/${topicId}/complete`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Sessions
  async createSession(data: {
    skillId: string;
    topicId?: string | null;
    date: string;
    duration_minutes: number;
    note?: string;
  }) {
    return fetchAPI('/sessions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getSessions(filters?: {
    skillId?: string;
    from?: string;
    to?: string;
  }) {
    const params = new URLSearchParams();
    if (filters?.skillId) params.append('skillId', filters.skillId);
    if (filters?.from) params.append('from', filters.from);
    if (filters?.to) params.append('to', filters.to);
    return fetchAPI(`/sessions?${params.toString()}`);
  },

  // Timetables
  async createTimetable(data: {
    skillId?: string | null;
    title?: string;
    timezone?: string;
  }) {
    return fetchAPI('/timetables', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getTimetables() {
    return fetchAPI('/timetables');
  },

  async createSlot(timetableId: string, data: {
    weekday: number;
    start_time: string;
    end_time: string;
    default_duration_minutes?: number;
    topicId?: string | null;
    label?: string;
  }) {
    return fetchAPI(`/timetables/${timetableId}/slots`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getTimetableWeek(timetableId: string, startDate: string) {
    return fetchAPI(`/timetables/${timetableId}/week?startDate=${startDate}`);
  },

  async markSlotDone(timetableId: string, slotId: string, data: {
    date: string;
    duration_minutes: number;
    note?: string;
  }) {
    return fetchAPI(`/timetables/${timetableId}/slots/${slotId}/mark-done`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateSlot(timetableId: string, slotId: string, data: {
    weekday?: number;
    start_time?: string;
    end_time?: string;
    default_duration_minutes?: number;
    topicId?: string | null;
    label?: string;
  }) {
    return fetchAPI(`/timetables/${timetableId}/slots/${slotId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteSlot(timetableId: string, slotId: string) {
    return fetchAPI(`/timetables/${timetableId}/slots/${slotId}`, {
      method: 'DELETE',
    });
  },

  // Analytics
  async getAnalyticsSummary(filters?: { from?: string; to?: string }) {
    const params = new URLSearchParams();
    if (filters?.from) params.append('from', filters.from);
    if (filters?.to) params.append('to', filters.to);
    return fetchAPI(`/analytics/summary?${params.toString()}`);
  },

  async getStreak() {
    return fetchAPI('/analytics/streak');
  },

  async getTimeDistribution() {
    return fetchAPI('/analytics/time-distribution');
  },

  async getSkillsBreakdown() {
    return fetchAPI('/analytics/skills-breakdown');
  },

  async getProgressTimeline(days: number = 30) {
    return fetchAPI(`/analytics/progress-timeline?days=${days}`);
  },

  async getWeeklyComparison() {
    return fetchAPI('/analytics/weekly-comparison');
  },

  // Gamification
  async getUserProgress() {
    return fetchAPI('/gamification/progress');
  },

  async addXP(amount: number, reason?: string) {
    return fetchAPI('/gamification/xp/add', {
      method: 'POST',
      body: JSON.stringify({ amount, reason }),
    });
  },

  async getAchievements() {
    return fetchAPI('/gamification/achievements');
  },

  async checkAchievements() {
    return fetchAPI('/gamification/achievements/check', {
      method: 'POST',
    });
  },

  async getLeaderboard(limit: number = 10) {
    return fetchAPI(`/gamification/leaderboard?limit=${limit}`);
  },

  // Quizzes
  async generateQuiz(skillId: string, numQuestions: number = 5) {
    return fetchAPI('/quizzes/generate', {
      method: 'POST',
      body: JSON.stringify({ skillId, numQuestions }),
    });
  },

  async getQuiz(quizId: string) {
    return fetchAPI(`/quizzes/${quizId}`);
  },

  async submitQuiz(quizId: string, answers: number[]) {
    return fetchAPI(`/quizzes/${quizId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
  },

  async getTopicQuizAttempts(topicId: string) {
    return fetchAPI(`/quizzes/topic/${topicId}/attempts`);
  },

  // Import/Export
  async importRoadmap(formData: FormData) {
    const token = await getAuthToken();
    const response = await fetch(`${API_BASE_URL}/imports/roadmap`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData, // Don't set Content-Type, browser will set it with boundary
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Import failed');
    }

    return response.json();
  },

  async downloadTemplate() {
    const token = await getAuthToken();
    return fetch(`${API_BASE_URL}/imports/template`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  // Notes API
  async createNote(data: {
    skillId?: string;
    topicId?: string;
    title?: string;
    body?: string;
    tags?: string[];
    is_favorite?: boolean;
  }) {
    return fetchAPI('/notes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getNotes(params?: {
    skillId?: string;
    topicId?: string;
    q?: string;
    tags?: string[];
    limit?: number;
    offset?: number;
    sortBy?: string;
    sortOrder?: string;
  }) {
    // Filter out undefined values
    const filteredParams: any = {};
    if (params) {
      Object.keys(params).forEach((key) => {
        const value = (params as any)[key];
        if (value !== undefined && value !== null && value !== 'undefined') {
          filteredParams[key] = value;
        }
      });
    }
    const queryString = new URLSearchParams(filteredParams).toString();
    return fetchAPI(`/notes${queryString ? `?${queryString}` : ''}`);
  },

  async getNoteById(id: string) {
    return fetchAPI(`/notes/${id}`);
  },

  async updateNote(
    id: string,
    data: {
      title?: string;
      body?: string;
      tags?: string[];
      is_favorite?: boolean;
    }
  ) {
    return fetchAPI(`/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteNote(id: string) {
    return fetchAPI(`/notes/${id}`, {
      method: 'DELETE',
    });
  },

  async uploadNoteAttachment(noteId: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);

    const token = await getAuthToken();
    const response = await fetch(`${API_BASE_URL}/notes/${noteId}/attachments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Upload failed');
    }

    return response.json();
  },

  async deleteNoteAttachment(noteId: string, attachmentId: string) {
    return fetchAPI(`/notes/${noteId}/attachments/${attachmentId}`, {
      method: 'DELETE',
    });
  },

  async linkNoteToSession(noteId: string, sessionId: string) {
    return fetchAPI(`/notes/${noteId}/link`, {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    });
  },

  async linkNoteToQuiz(noteId: string, quizAttemptId: string) {
    return fetchAPI(`/notes/${noteId}/link`, {
      method: 'POST',
      body: JSON.stringify({ quizAttemptId }),
    });
  },

  async getNoteLinks(noteId: string) {
    return fetchAPI(`/notes/${noteId}/links`);
  },

  async exportNotes(skillId?: string, topicId?: string) {
    const params = new URLSearchParams();
    if (skillId) params.append('skillId', skillId);
    if (topicId) params.append('topicId', topicId);

    const token = await getAuthToken();
    return fetch(`${API_BASE_URL}/notes/export/markdown?${params}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  // AI Features
  async summarizeNote(noteId: string) {
    return fetchAPI(`/ai/notes/${noteId}/summarize`, {
      method: 'POST',
    });
  },

  async generateFlashcardsFromNote(noteId: string, count: number = 5) {
    return fetchAPI(`/ai/notes/${noteId}/flashcards`, {
      method: 'POST',
      body: JSON.stringify({ count }),
    });
  },

  async generateAdaptiveQuiz(topicTitle: string, difficulty: string = 'medium', count: number = 5) {
    return fetchAPI('/ai/quiz/adaptive', {
      method: 'POST',
      body: JSON.stringify({ topicTitle, difficulty, count }),
    });
  },

  async getStudySuggestions() {
    return fetchAPI('/ai/suggestions');
  },

  async actOnSuggestion(suggestionId: string) {
    return fetchAPI(`/ai/suggestions/${suggestionId}/act`, {
      method: 'POST',
    });
  },

  async dismissSuggestion(suggestionId: string) {
    return fetchAPI(`/ai/suggestions/${suggestionId}/dismiss`, {
      method: 'POST',
    });
  },

  // Flashcards
  async getFlashcards(params?: {
    noteId?: string;
    skillId?: string;
    topicId?: string;
    dueOnly?: boolean;
  }) {
    const filteredParams: any = {};
    if (params) {
      Object.keys(params).forEach((key) => {
        const value = (params as any)[key];
        if (value !== undefined && value !== null) {
          filteredParams[key] = value;
        }
      });
    }
    const queryString = new URLSearchParams(filteredParams).toString();
    return fetchAPI(`/flashcards${queryString ? `?${queryString}` : ''}`);
  },

  async getDueFlashcards(limit: number = 20) {
    return fetchAPI(`/flashcards/due?limit=${limit}`);
  },

  async getFlashcardStats() {
    return fetchAPI('/flashcards/stats');
  },

  async createFlashcard(data: {
    noteId?: string;
    skillId?: string;
    topicId?: string;
    question: string;
    answer: string;
  }) {
    return fetchAPI('/flashcards', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async reviewFlashcard(flashcardId: string, quality: number, timeSpentSeconds?: number) {
    return fetchAPI(`/flashcards/${flashcardId}/review`, {
      method: 'POST',
      body: JSON.stringify({ quality, timeSpentSeconds }),
    });
  },

  async updateFlashcard(flashcardId: string, data: { question?: string; answer?: string }) {
    return fetchAPI(`/flashcards/${flashcardId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteFlashcard(flashcardId: string) {
    return fetchAPI(`/flashcards/${flashcardId}`, {
      method: 'DELETE',
    });
  },

  async generateFlashcardsAPI(noteId: string, count: number = 5) {
    return fetchAPI('/flashcards/generate', {
      method: 'POST',
      body: JSON.stringify({ noteId, count }),
    });
  },

  // Learning Plans
  async createLearningPlan(data: {
    subject: string;
    days: number;
    hoursPerDay: number;
    currentLevel: 'beginner' | 'intermediate' | 'advanced';
  }) {
    return fetchAPI('/learning-plans', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getLearningPlans(status?: string) {
    return fetchAPI(`/learning-plans${status ? `?status=${status}` : ''}`);
  },

  async getLearningPlan(planId: string) {
    return fetchAPI(`/learning-plans/${planId}`);
  },

  async getTodaySchedule(planId: string) {
    return fetchAPI(`/learning-plans/${planId}/schedule/today`);
  },

  async getLearningPlanReport(planId: string) {
    return fetchAPI(`/learning-plans/${planId}/report`);
  },

  async updateLearningPlanStatus(planId: string, status: string) {
    return fetchAPI(`/learning-plans/${planId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  async updateLearningPlanProgress(planId: string) {
    return fetchAPI(`/learning-plans/${planId}/update-progress`, {
      method: 'POST',
    });
  },

  // Portfolio (Stage 4)
  async getPortfolioData() {
    return fetchAPI('/portfolio/data');
  },

  async createPortfolioSnapshot() {
    return fetchAPI('/portfolio/snapshot', {
      method: 'POST',
    });
  },

  async getPortfolioSnapshots() {
    return fetchAPI('/portfolio/snapshots');
  },

  // Recommendations (Stage 4)
  async getRecommendations() {
    return fetchAPI('/recommendations');
  },

  async generateRecommendations() {
    return fetchAPI('/recommendations/generate', {
      method: 'POST',
    });
  },

  async acceptRecommendation(id: string) {
    return fetchAPI(`/recommendations/${id}/accept`, {
      method: 'PUT',
    });
  },

  async dismissRecommendation(id: string) {
    return fetchAPI(`/recommendations/${id}/dismiss`, {
      method: 'PUT',
    });
  },

  // Journal (Stage 4)
  async getJournalEntries(limit = 30) {
    return fetchAPI(`/journal/entries?limit=${limit}`);
  },

  async getJournalEntry(date: string) {
    return fetchAPI(`/journal/entries/${date}`);
  },

  async createJournalEntry(entry: any) {
    return fetchAPI('/journal/entries', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  },

  async deleteJournalEntry(id: string) {
    return fetchAPI(`/journal/entries/${id}`, {
      method: 'DELETE',
    });
  },

  // Profile (Stage 4)
  async getProfile() {
    return fetchAPI('/profile');
  },

  async updateProfile(profile: any) {
    return fetchAPI('/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    });
  },

  async generateAvatar() {
    return fetchAPI('/profile/avatar/generate', {
      method: 'POST',
    });
  },

  // Resources (Stage 4)
  async getTopicResources(topicId: string) {
    return fetchAPI(`/resources/topic/${topicId}`);
  },

  async createResource(resource: any) {
    return fetchAPI('/resources', {
      method: 'POST',
      body: JSON.stringify(resource),
    });
  },

  async updateResourceProgress(resourceId: string, progress: any) {
    return fetchAPI(`/resources/${resourceId}/progress`, {
      method: 'PUT',
      body: JSON.stringify(progress),
    });
  },

  // Chat (Stage 4)
  async createConversation(title?: string) {
    return fetchAPI('/chat/conversations', {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
  },

  async getConversations() {
    return fetchAPI('/chat/conversations');
  },

  async getConversationMessages(conversationId: string) {
    return fetchAPI(`/chat/conversations/${conversationId}/messages`);
  },

  async sendChatMessage(conversationId: string, message: string) {
    return fetchAPI('/chat/send', {
      method: 'POST',
      body: JSON.stringify({ conversationId, message }),
    });
  },

  async deleteConversation(conversationId: string) {
    return fetchAPI(`/chat/conversations/${conversationId}`, {
      method: 'DELETE',
    });
  },

  // ============================================
  // Goals API
  // ============================================
  async getGoals() {
    return fetchAPI('/goals');
  },

  async createGoal(data: {
    title: string;
    description?: string;
    goal_type: 'daily' | 'weekly' | 'monthly' | 'custom';
    target_value: number;
    unit: 'minutes' | 'sessions' | 'skills' | 'flashcards' | 'topics';
    skill_id?: string;
    deadline?: string;
  }) {
    return fetchAPI('/goals', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateGoal(id: string, data: Partial<{
    title: string;
    description: string;
    target_value: number;
    is_active: boolean;
  }>) {
    return fetchAPI(`/goals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteGoal(id: string) {
    return fetchAPI(`/goals/${id}`, {
      method: 'DELETE',
    });
  },

  async completeGoal(id: string) {
    return fetchAPI(`/goals/${id}/complete`, {
      method: 'POST',
    });
  },

  // ============================================
  // User Resources API
  // ============================================
  async getUserResources(filters?: {
    skill_id?: string;
    topic_id?: string;
    type?: string;
    completed?: boolean;
  }) {
    const params = new URLSearchParams();
    if (filters?.skill_id) params.append('skill_id', filters.skill_id);
    if (filters?.topic_id) params.append('topic_id', filters.topic_id);
    if (filters?.type) params.append('type', filters.type);
    if (filters?.completed !== undefined) params.append('completed', String(filters.completed));
    
    const query = params.toString();
    return fetchAPI(`/user-resources${query ? `?${query}` : ''}`);
  },

  async createUserResource(data: {
    title: string;
    url: string;
    resource_type: 'video' | 'article' | 'course' | 'book' | 'documentation' | 'other';
    description?: string;
    notes?: string;
    skill_id?: string;
    topic_id?: string;
  }) {
    return fetchAPI('/user-resources', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateUserResource(id: string, data: Partial<{
    title: string;
    url: string;
    resource_type: string;
    description: string;
    notes: string;
    is_completed: boolean;
    rating: number;
  }>) {
    return fetchAPI(`/user-resources/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteUserResource(id: string) {
    return fetchAPI(`/user-resources/${id}`, {
      method: 'DELETE',
    });
  },

  async toggleResourceComplete(id: string) {
    return fetchAPI(`/user-resources/${id}/toggle-complete`, {
      method: 'POST',
    });
  },

  async rateResource(id: string, rating: number) {
    return fetchAPI(`/user-resources/${id}/rate`, {
      method: 'POST',
      body: JSON.stringify({ rating }),
    });
  },

  // ============================================
  // User Settings API
  // ============================================
  async getUserSettings() {
    return fetchAPI('/settings');
  },

  async updateUserSettings(data: {
    theme?: 'light' | 'dark' | 'system';
    accent_color?: string;
    notify_study_reminders?: boolean;
    notify_daily_challenges?: boolean;
    notify_achievements?: boolean;
    notify_streak_alerts?: boolean;
    sound_enabled?: boolean;
    pomodoro_focus_duration?: number;
    pomodoro_short_break?: number;
    pomodoro_long_break?: number;
    pomodoro_auto_start_breaks?: boolean;
    pomodoro_auto_start_pomodoros?: boolean;
    reduced_motion?: boolean;
    high_contrast?: boolean;
    font_size?: 'small' | 'medium' | 'large';
  }) {
    return fetchAPI('/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async updateThemeSettings(data: { theme?: string; accent_color?: string }) {
    return fetchAPI('/settings/theme', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async updateNotificationSettings(data: {
    notify_study_reminders?: boolean;
    notify_daily_challenges?: boolean;
    notify_achievements?: boolean;
    notify_streak_alerts?: boolean;
    sound_enabled?: boolean;
  }) {
    return fetchAPI('/settings/notifications', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async updatePomodoroSettings(data: {
    pomodoro_focus_duration?: number;
    pomodoro_short_break?: number;
    pomodoro_long_break?: number;
    pomodoro_auto_start_breaks?: boolean;
    pomodoro_auto_start_pomodoros?: boolean;
  }) {
    return fetchAPI('/settings/pomodoro', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async resetSettings() {
    return fetchAPI('/settings/reset', {
      method: 'POST',
    });
  },

  // ============================================
  // Daily Challenges API
  // ============================================
  async getDailyChallenges() {
    return fetchAPI('/daily-challenges/today');
  },

  async claimChallengeXP(challengeId: string) {
    return fetchAPI(`/daily-challenges/${challengeId}/claim`, {
      method: 'POST',
    });
  },

  async getChallengeHistory(limit?: number) {
    return fetchAPI(`/daily-challenges/history${limit ? `?limit=${limit}` : ''}`);
  },

  // ============================================
  // Pomodoro Sessions API
  // ============================================
  async logPomodoroSession(data: {
    skill_id?: string;
    topic_id?: string;
    focus_duration: number;
    break_duration?: number;
    sessions_completed?: number;
    ambient_sound?: string;
    notes?: string;
  }) {
    return fetchAPI('/pomodoro/sessions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getPomodoroSessions(filters?: {
    from?: string;
    to?: string;
    skill_id?: string;
    limit?: number;
  }) {
    const params = new URLSearchParams();
    if (filters?.from) params.append('from', filters.from);
    if (filters?.to) params.append('to', filters.to);
    if (filters?.skill_id) params.append('skill_id', filters.skill_id);
    if (filters?.limit) params.append('limit', String(filters.limit));
    
    const query = params.toString();
    return fetchAPI(`/pomodoro/sessions${query ? `?${query}` : ''}`);
  },

  async getPomodoroStats() {
    return fetchAPI('/pomodoro/stats');
  },

  // =====================================================
  // SOCIAL - STUDY GROUPS
  // =====================================================
  
  async createStudyGroup(data: { name: string; description?: string; isPublic?: boolean; maxMembers?: number }) {
    return fetchAPI('/social/groups', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getPublicGroups(params?: { search?: string; limit?: number; offset?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.limit) query.append('limit', String(params.limit));
    if (params?.offset) query.append('offset', String(params.offset));
    return fetchAPI(`/social/groups${query.toString() ? `?${query}` : ''}`);
  },

  async getMyGroups() {
    return fetchAPI('/social/groups/my');
  },

  async getGroupDetails(groupId: string) {
    return fetchAPI(`/social/groups/${groupId}`);
  },

  async joinGroup(groupId: string, inviteCode?: string) {
    return fetchAPI(`/social/groups/${groupId}/join`, {
      method: 'POST',
      body: JSON.stringify({ inviteCode }),
    });
  },

  async leaveGroup(groupId: string) {
    return fetchAPI(`/social/groups/${groupId}/leave`, { method: 'DELETE' });
  },

  async getGroupMessages(groupId: string, params?: { limit?: number; before?: string }) {
    const query = new URLSearchParams();
    if (params?.limit) query.append('limit', String(params.limit));
    if (params?.before) query.append('before', params.before);
    return fetchAPI(`/social/groups/${groupId}/messages${query.toString() ? `?${query}` : ''}`);
  },

  async sendGroupMessage(groupId: string, content: string, messageType?: string, replyToId?: string) {
    return fetchAPI(`/social/groups/${groupId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, messageType, replyToId }),
    });
  },

  async getGroupLeaderboard(groupId: string, period?: string) {
    return fetchAPI(`/social/groups/${groupId}/leaderboard?period=${period || 'weekly'}`);
  },

  // =====================================================
  // SOCIAL - ACCOUNTABILITY PARTNERS
  // =====================================================

  async sendPartnerRequest(toUserId: string, message?: string) {
    return fetchAPI('/social/partners/request', {
      method: 'POST',
      body: JSON.stringify({ toUserId, message }),
    });
  },

  async getPartnerRequests() {
    return fetchAPI('/social/partners/requests');
  },

  async respondToPartnerRequest(requestId: string, status: 'accepted' | 'rejected') {
    return fetchAPI(`/social/partners/requests/${requestId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async getPartners() {
    return fetchAPI('/social/partners');
  },

  async partnerCheckIn(partnerId: string, data: {
    mood: string;
    goalsCompleted: number;
    goalsTotal: number;
    notes?: string;
    studyMinutes: number;
  }) {
    return fetchAPI(`/social/partners/${partnerId}/check-in`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getPartnerMessages(partnerId: string) {
    return fetchAPI(`/social/partners/${partnerId}/messages`);
  },

  async sendPartnerMessage(partnerId: string, content: string) {
    return fetchAPI(`/social/partners/${partnerId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  },

  // =====================================================
  // SOCIAL - SHARE ACHIEVEMENTS
  // =====================================================

  async shareAchievement(data: {
    achievementId?: string;
    shareType: string;
    title: string;
    description?: string;
    metadata?: Record<string, any>;
    visibility?: string;
    shareToGroups?: string[];
  }) {
    return fetchAPI('/social/achievements/share', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getAchievementFeed(params?: { limit?: number; offset?: number }) {
    const query = new URLSearchParams();
    if (params?.limit) query.append('limit', String(params.limit));
    if (params?.offset) query.append('offset', String(params.offset));
    return fetchAPI(`/social/achievements/feed${query.toString() ? `?${query}` : ''}`);
  },

  async likeAchievement(achievementId: string) {
    return fetchAPI(`/social/achievements/${achievementId}/like`, { method: 'POST' });
  },

  async unlikeAchievement(achievementId: string) {
    return fetchAPI(`/social/achievements/${achievementId}/like`, { method: 'DELETE' });
  },

  async commentOnAchievement(achievementId: string, content: string, replyToId?: string) {
    return fetchAPI(`/social/achievements/${achievementId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content, replyToId }),
    });
  },

  async getAchievementComments(achievementId: string) {
    return fetchAPI(`/social/achievements/${achievementId}/comments`);
  },

  // =====================================================
  // SOCIAL - USER PROFILES & FOLLOWS
  // =====================================================

  async getSocialProfile() {
    return fetchAPI('/social/profile');
  },

  async updateSocialProfile(data: {
    displayName?: string;
    bio?: string;
    location?: string;
    studyInterests?: string[];
    isPublic?: boolean;
    allowPartnerRequests?: boolean;
    allowGroupInvites?: boolean;
  }) {
    return fetchAPI('/social/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async getUserProfile(userId: string) {
    return fetchAPI(`/social/profile/${userId}`);
  },

  async followUser(userId: string) {
    return fetchAPI(`/social/follow/${userId}`, { method: 'POST' });
  },

  async unfollowUser(userId: string) {
    return fetchAPI(`/social/follow/${userId}`, { method: 'DELETE' });
  },

  async getFollowers(userId: string) {
    return fetchAPI(`/social/followers/${userId}`);
  },

  async getFollowing(userId: string) {
    return fetchAPI(`/social/following/${userId}`);
  },

  async searchUsers(query: string) {
    return fetchAPI(`/social/users/search?query=${encodeURIComponent(query)}`);
  },

  // =====================================================
  // COMMUNITY DECKS
  // =====================================================

  async getCommunityDecks(params?: {
    search?: string;
    category?: string;
    difficulty?: string;
    sortBy?: string;
    limit?: number;
    offset?: number;
  }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.category) query.append('category', params.category);
    if (params?.difficulty) query.append('difficulty', params.difficulty);
    if (params?.sortBy) query.append('sortBy', params.sortBy);
    if (params?.limit) query.append('limit', String(params.limit));
    if (params?.offset) query.append('offset', String(params.offset));
    return fetchAPI(`/community-decks${query.toString() ? `?${query}` : ''}`);
  },

  async getFeaturedDecks() {
    return fetchAPI('/community-decks/featured');
  },

  async getDeckCategories() {
    return fetchAPI('/community-decks/categories');
  },

  async getMyCreatedDecks() {
    return fetchAPI('/community-decks/my');
  },

  async getMyDownloadedDecks() {
    return fetchAPI('/community-decks/downloaded');
  },

  async getCommunityDeckDetails(deckId: string) {
    return fetchAPI(`/community-decks/${deckId}`);
  },

  async createCommunityDeck(data: {
    title: string;
    description?: string;
    category?: string;
    tags?: string[];
    difficulty?: string;
    cards?: Array<{ front: string; back: string; hint?: string; explanation?: string }>;
  }) {
    return fetchAPI('/community-decks', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateCommunityDeck(deckId: string, data: any) {
    return fetchAPI(`/community-decks/${deckId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async publishDeck(deckId: string, isPublished: boolean) {
    return fetchAPI(`/community-decks/${deckId}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ isPublished }),
    });
  },

  async downloadDeck(deckId: string) {
    return fetchAPI(`/community-decks/${deckId}/download`, { method: 'POST' });
  },

  async likeDeck(deckId: string) {
    return fetchAPI(`/community-decks/${deckId}/like`, { method: 'POST' });
  },

  async unlikeDeck(deckId: string) {
    return fetchAPI(`/community-decks/${deckId}/like`, { method: 'DELETE' });
  },

  async reviewDeck(deckId: string, rating: number, reviewText?: string) {
    return fetchAPI(`/community-decks/${deckId}/reviews`, {
      method: 'POST',
      body: JSON.stringify({ rating, reviewText }),
    });
  },

  async getDeckReviews(deckId: string) {
    return fetchAPI(`/community-decks/${deckId}/reviews`);
  },

  // =====================================================
  // STUDY ROOMS
  // =====================================================

  async getActiveStudyRooms(params?: { limit?: number; offset?: number }) {
    const query = new URLSearchParams();
    if (params?.limit) query.append('limit', String(params.limit));
    if (params?.offset) query.append('offset', String(params.offset));
    return fetchAPI(`/study-rooms${query.toString() ? `?${query}` : ''}`);
  },

  async getStudyRoomDetails(roomId: string) {
    return fetchAPI(`/study-rooms/${roomId}`);
  },

  async createStudyRoom(data: {
    name: string;
    description?: string;
    roomType?: 'public' | 'private' | 'group';
    groupId?: string;
    maxParticipants?: number;
    ambientSound?: string;
    backgroundTheme?: string;
    pomodoroEnabled?: boolean;
    pomodoroFocusMinutes?: number;
    pomodoroBreakMinutes?: number;
  }) {
    return fetchAPI('/study-rooms', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async joinStudyRoom(roomId: string, currentTask?: string) {
    return fetchAPI(`/study-rooms/${roomId}/join`, {
      method: 'POST',
      body: JSON.stringify({ currentTask }),
    });
  },

  async leaveStudyRoom(roomId: string) {
    return fetchAPI(`/study-rooms/${roomId}/leave`, { method: 'POST' });
  },

  async updateRoomStatus(roomId: string, data: {
    status?: 'focusing' | 'break' | 'idle' | 'away';
    currentTask?: string;
    isMuted?: boolean;
    isCameraOn?: boolean;
  }) {
    return fetchAPI(`/study-rooms/${roomId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async getRoomMessages(roomId: string, params?: { limit?: number; before?: string }) {
    const query = new URLSearchParams();
    if (params?.limit) query.append('limit', String(params.limit));
    if (params?.before) query.append('before', params.before);
    return fetchAPI(`/study-rooms/${roomId}/messages${query.toString() ? `?${query}` : ''}`);
  },

  async sendRoomMessage(roomId: string, content: string) {
    return fetchAPI(`/study-rooms/${roomId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  },

  async startRoomPomodoro(roomId: string, sessionType: 'focus' | 'short_break' | 'long_break') {
    return fetchAPI(`/study-rooms/${roomId}/pomodoro/start`, {
      method: 'POST',
      body: JSON.stringify({ sessionType }),
    });
  },

  async endRoomPomodoro(roomId: string) {
    return fetchAPI(`/study-rooms/${roomId}/pomodoro/end`, { method: 'POST' });
  },

  async endStudyRoom(roomId: string) {
    return fetchAPI(`/study-rooms/${roomId}/end`, { method: 'POST' });
  },

  async getRoomStats(roomId: string) {
    return fetchAPI(`/study-rooms/${roomId}/stats`);
  },
};

