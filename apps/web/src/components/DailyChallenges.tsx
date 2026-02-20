import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

interface Challenge {
  id: string;
  title: string;
  description: string;
  type: 'study_time' | 'sessions' | 'flashcards' | 'quiz' | 'streak';
  target: number;
  current: number;
  xpReward: number;
  completed: boolean;
  icon: string;
}

// Generate daily challenges based on current date (deterministic)
function generateDailyChallenges(userId: string, stats: any): Challenge[] {
  const today = new Date().toISOString().split('T')[0];
  const seed = today + userId;
  
  const allChallenges: Omit<Challenge, 'current' | 'completed'>[] = [
    {
      id: 'study_30',
      title: 'Quick Study',
      description: 'Study for 30 minutes today',
      type: 'study_time',
      target: 30,
      xpReward: 25,
      icon: '📚',
    },
    {
      id: 'study_60',
      title: 'Dedicated Learner',
      description: 'Study for 1 hour today',
      type: 'study_time',
      target: 60,
      xpReward: 50,
      icon: '🎯',
    },
    {
      id: 'study_120',
      title: 'Marathon Session',
      description: 'Study for 2 hours today',
      type: 'study_time',
      target: 120,
      xpReward: 100,
      icon: '🏃',
    },
    {
      id: 'sessions_2',
      title: 'Double Session',
      description: 'Complete 2 study sessions',
      type: 'sessions',
      target: 2,
      xpReward: 30,
      icon: '✌️',
    },
    {
      id: 'sessions_3',
      title: 'Triple Threat',
      description: 'Complete 3 study sessions',
      type: 'sessions',
      target: 3,
      xpReward: 50,
      icon: '🔱',
    },
    {
      id: 'flashcards_10',
      title: 'Card Shark',
      description: 'Review 10 flashcards',
      type: 'flashcards',
      target: 10,
      xpReward: 20,
      icon: '🃏',
    },
    {
      id: 'flashcards_25',
      title: 'Memory Master',
      description: 'Review 25 flashcards',
      type: 'flashcards',
      target: 25,
      xpReward: 40,
      icon: '🧠',
    },
    {
      id: 'quiz_1',
      title: 'Quiz Whiz',
      description: 'Complete a quiz',
      type: 'quiz',
      target: 1,
      xpReward: 35,
      icon: '❓',
    },
    {
      id: 'streak_keep',
      title: 'Keep the Fire',
      description: 'Maintain your study streak',
      type: 'streak',
      target: 1,
      xpReward: 25,
      icon: '🔥',
    },
  ];

  // Select 3 challenges based on seed (deterministic per day)
  const hashCode = (s: string) => s.split('').reduce((a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0, 0);
  const hash = Math.abs(hashCode(seed));
  
  const selected: Challenge[] = [];
  const indices = [hash % allChallenges.length, (hash * 2) % allChallenges.length, (hash * 3) % allChallenges.length];
  const uniqueIndices = [...new Set(indices)].slice(0, 3);
  
  while (uniqueIndices.length < 3) {
    const newIndex = (uniqueIndices[uniqueIndices.length - 1] + 1) % allChallenges.length;
    if (!uniqueIndices.includes(newIndex)) {
      uniqueIndices.push(newIndex);
    }
  }

  uniqueIndices.forEach((index) => {
    const challenge = allChallenges[index];
    let current = 0;
    let completed = false;

    switch (challenge.type) {
      case 'study_time':
        current = stats?.todayMinutes || 0;
        completed = current >= challenge.target;
        break;
      case 'sessions':
        current = stats?.todaySessions || 0;
        completed = current >= challenge.target;
        break;
      case 'flashcards':
        current = stats?.todayFlashcards || 0;
        completed = current >= challenge.target;
        break;
      case 'quiz':
        current = stats?.todayQuizzes || 0;
        completed = current >= challenge.target;
        break;
      case 'streak':
        current = stats?.currentStreak || 0;
        completed = current >= challenge.target;
        break;
    }

    selected.push({
      ...challenge,
      current: Math.min(current, challenge.target),
      completed,
    });
  });

  return selected;
}

export default function DailyChallenges() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const queryClient = useQueryClient();

  const { data: summary } = useQuery({
    queryKey: ['analytics-summary-today'],
    queryFn: () => api.getAnalyticsSummary({ 
      from: new Date().toISOString().split('T')[0],
      to: new Date().toISOString().split('T')[0],
    }),
  });

  const { data: streak } = useQuery({
    queryKey: ['streak'],
    queryFn: () => api.getStreak(),
  });

  const { data: flashcardStats } = useQuery({
    queryKey: ['flashcard-stats'],
    queryFn: () => api.getFlashcardStats(),
  });

  const claimRewardMutation = useMutation({
    mutationFn: (xp: number) => api.addXP(xp, 'Daily challenge completed'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-progress'] });
    },
  });

  useEffect(() => {
    const stats = {
      todayMinutes: summary?.totalMinutes || 0,
      todaySessions: summary?.totalSessions || 0,
      todayFlashcards: flashcardStats?.reviewedToday || 0,
      todayQuizzes: 0,
      currentStreak: streak?.current_streak || 0,
    };

    const userId = 'user'; // This would come from auth context
    setChallenges(generateDailyChallenges(userId, stats));
  }, [summary, streak, flashcardStats]);

  const completedCount = challenges.filter((c) => c.completed).length;
  const totalXP = challenges.filter((c) => c.completed).reduce((sum, c) => sum + c.xpReward, 0);

  // Calculate time until reset (midnight)
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const hoursLeft = Math.floor((midnight.getTime() - now.getTime()) / (1000 * 60 * 60));
  const minutesLeft = Math.floor(((midnight.getTime() - now.getTime()) % (1000 * 60 * 60)) / (1000 * 60));

  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">⚡</span>
          <div>
            <h2 className="font-bold text-surface-900 dark:text-white">Daily Challenges</h2>
            <p className="text-xs text-surface-500 dark:text-surface-400">
              Resets in {hoursLeft}h {minutesLeft}m
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-bold text-primary-600 dark:text-primary-400">
            {completedCount}/{challenges.length}
          </div>
          <div className="text-xs text-surface-500 dark:text-surface-400">
            +{totalXP} XP earned
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {challenges.map((challenge) => (
          <div
            key={challenge.id}
            className={`p-3 rounded-xl border transition-all ${
              challenge.completed
                ? 'bg-accent-emerald/10 dark:bg-accent-emerald/20 border-accent-emerald/30'
                : 'bg-surface-50 dark:bg-surface-800/50 border-surface-200 dark:border-surface-700'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl ${
                challenge.completed 
                  ? 'bg-accent-emerald/20' 
                  : 'bg-surface-100 dark:bg-surface-700'
              }`}>
                {challenge.completed ? '✅' : challenge.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className={`font-medium text-sm ${
                    challenge.completed 
                      ? 'text-accent-emerald' 
                      : 'text-surface-900 dark:text-white'
                  }`}>
                    {challenge.title}
                  </h3>
                  <span className={`text-xs font-semibold ${
                    challenge.completed 
                      ? 'text-accent-emerald' 
                      : 'text-primary-600 dark:text-primary-400'
                  }`}>
                    +{challenge.xpReward} XP
                  </span>
                </div>
                <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
                  {challenge.description}
                </p>
                <div className="mt-2">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-surface-500 dark:text-surface-400">
                      {challenge.current}/{challenge.target}
                    </span>
                    <span className="text-surface-400 dark:text-surface-500">
                      {Math.round((challenge.current / challenge.target) * 100)}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-surface-200 dark:bg-surface-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        challenge.completed 
                          ? 'bg-accent-emerald' 
                          : 'bg-primary-500'
                      }`}
                      style={{ width: `${Math.min((challenge.current / challenge.target) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {completedCount === challenges.length && (
        <div className="mt-4 p-3 rounded-xl bg-gradient-to-r from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 border border-amber-200 dark:border-amber-800/50 text-center">
          <span className="text-2xl">🎉</span>
          <p className="font-semibold text-amber-800 dark:text-amber-200 mt-1">
            All challenges completed!
          </p>
          <p className="text-xs text-amber-600 dark:text-amber-300 mt-0.5">
            Come back tomorrow for new challenges
          </p>
        </div>
      )}
    </div>
  );
}

