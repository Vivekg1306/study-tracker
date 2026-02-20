import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export default function StreakReminder() {
  const [dismissed, setDismissed] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  const { data: streak } = useQuery({
    queryKey: ['streak'],
    queryFn: () => api.getStreak(),
  });

  const { data: todaySummary } = useQuery({
    queryKey: ['analytics-summary-today'],
    queryFn: () => api.getAnalyticsSummary({
      from: new Date().toISOString().split('T')[0],
      to: new Date().toISOString().split('T')[0],
    }),
  });

  const currentStreak = streak?.current_streak || 0;
  const studiedToday = (todaySummary?.totalMinutes || 0) > 0;
  
  // Check if we should show celebration for milestone streaks
  useEffect(() => {
    if (currentStreak > 0 && [7, 14, 30, 60, 100, 365].includes(currentStreak)) {
      setShowCelebration(true);
      const timer = setTimeout(() => setShowCelebration(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [currentStreak]);

  // Don't show if user has already studied today or streak is 0
  if (dismissed || studiedToday || currentStreak === 0) return null;

  const getStreakMessage = () => {
    if (currentStreak >= 100) {
      return { emoji: '🏆', text: `Incredible! ${currentStreak} day streak! Don't break it!`, color: 'from-amber-500 to-yellow-500' };
    } else if (currentStreak >= 30) {
      return { emoji: '🔥', text: `Amazing ${currentStreak} day streak! Keep the fire burning!`, color: 'from-orange-500 to-red-500' };
    } else if (currentStreak >= 7) {
      return { emoji: '⭐', text: `Great ${currentStreak} day streak! Study today to continue!`, color: 'from-purple-500 to-primary-500' };
    } else {
      return { emoji: '💪', text: `${currentStreak} day streak! Don't lose your momentum!`, color: 'from-primary-500 to-accent-cyan' };
    }
  };

  const message = getStreakMessage();

  // Calculate hours until midnight
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const hoursLeft = Math.floor((midnight.getTime() - now.getTime()) / (1000 * 60 * 60));

  return (
    <>
      {/* Celebration Modal for milestones */}
      {showCelebration && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-surface-900 rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl animate-scale-in">
            <div className="text-6xl mb-4 animate-bounce">🎉</div>
            <h2 className="text-2xl font-bold text-surface-900 dark:text-white mb-2">
              Streak Milestone!
            </h2>
            <p className="text-lg text-primary-600 dark:text-primary-400 font-semibold mb-4">
              {currentStreak} Days! 
            </p>
            <p className="text-surface-600 dark:text-surface-400 mb-6">
              You've been consistently learning for {currentStreak} days. Keep up the amazing work!
            </p>
            <button
              onClick={() => setShowCelebration(false)}
              className="btn btn-primary w-full"
            >
              Thanks! 🙌
            </button>
          </div>
        </div>
      )}

      {/* Reminder Banner */}
      <div className={`fixed top-4 right-4 z-50 max-w-sm animate-slide-in-right`}>
        <div className={`bg-gradient-to-r ${message.color} rounded-2xl p-4 shadow-xl border border-white/20`}>
          <div className="flex items-start gap-3">
            <span className="text-3xl">{message.emoji}</span>
            <div className="flex-1">
              <p className="font-semibold text-white">
                {message.text}
              </p>
              <p className="text-white/80 text-sm mt-1">
                ⏰ {hoursLeft}h left to study today
              </p>
            </div>
            <button
              onClick={() => setDismissed(true)}
              className="text-white/70 hover:text-white transition-colors"
              aria-label="Dismiss"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="mt-3 flex gap-2">
            <a
              href="/"
              className="flex-1 btn bg-white/20 hover:bg-white/30 text-white text-sm py-2 border border-white/30"
            >
              Study Now
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

