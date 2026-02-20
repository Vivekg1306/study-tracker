import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export default function StreakDisplay() {
  const { data: streak, isLoading } = useQuery({
    queryKey: ['streak'],
    queryFn: () => api.getStreak(),
  });

  if (isLoading || !streak) {
    return (
      <div className="card p-4 sm:p-6 animate-pulse" role="status" aria-label="Loading streak data">
        <div className="flex items-center gap-4">
          <div className="skeleton w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex-shrink-0" />
          <div className="flex-1">
            <div className="skeleton h-3 sm:h-4 w-24 mb-2" />
            <div className="skeleton h-6 sm:h-8 w-32" />
          </div>
        </div>
      </div>
    );
  }

  const currentStreak = streak.current_streak || 0;
  const longestStreak = streak.longest_streak || 0;

  // Get fire intensity based on streak
  const getStreakIntensity = () => {
    if (currentStreak >= 30) return { bg: 'from-rose-500 to-orange-500', icon: '🔥', label: 'On Fire!' };
    if (currentStreak >= 14) return { bg: 'from-orange-500 to-amber-500', icon: '🔥', label: 'Hot Streak!' };
    if (currentStreak >= 7) return { bg: 'from-amber-500 to-yellow-500', icon: '🔥', label: 'Week Strong!' };
    if (currentStreak >= 3) return { bg: 'from-yellow-500 to-lime-500', icon: '⚡', label: 'Building Up!' };
    return { bg: 'from-surface-400 to-surface-500', icon: '🌱', label: 'Getting Started' };
  };

  const intensity = getStreakIntensity();

  return (
    <article 
      className="card p-4 sm:p-6 relative overflow-hidden group"
      aria-label={`Study streak: ${currentStreak} days`}
    >
      {/* Background gradient */}
      <div className={`absolute inset-0 bg-gradient-to-br ${intensity.bg} opacity-5 group-hover:opacity-10 transition-opacity`} aria-hidden="true" />
      
      {/* Decorative circles */}
      <div className="absolute -top-8 -right-8 w-24 h-24 sm:w-32 sm:h-32 bg-gradient-to-br from-orange-500/20 to-amber-500/20 rounded-full blur-2xl" aria-hidden="true" />
      
      <div className="relative flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          {/* Streak icon */}
          <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-br ${intensity.bg} flex items-center justify-center shadow-lg flex-shrink-0`} aria-hidden="true">
            <span className="text-xl sm:text-2xl">{intensity.icon}</span>
          </div>
          
          {/* Streak info */}
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5 sm:mb-1 flex-wrap">
              <span className="text-xs sm:text-sm font-medium text-surface-500 dark:text-surface-400">
                Study Streak
              </span>
              {currentStreak >= 3 && (
                <span className="badge badge-warning text-[9px] sm:text-[10px] py-0.5">
                  {intensity.label}
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-1 sm:gap-2">
              <span className={`text-2xl sm:text-3xl font-bold bg-gradient-to-r ${intensity.bg} bg-clip-text text-transparent`}>
                {currentStreak}
              </span>
              <span className="text-sm sm:text-base text-surface-500 dark:text-surface-400 font-medium">
                {currentStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>
        </div>

        {/* Best streak */}
        <div className="text-right flex-shrink-0">
          <div className="text-[10px] sm:text-xs text-surface-400 dark:text-surface-500 mb-0.5 sm:mb-1">Best streak</div>
          <div className="flex items-center gap-1 justify-end text-surface-600 dark:text-surface-300">
            <svg className="w-3 h-3 sm:w-4 sm:h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            <span className="text-sm sm:text-base font-semibold">{longestStreak} days</span>
          </div>
        </div>

        {/* Celebration animation for high streaks */}
        {currentStreak >= 7 && (
          <div className="absolute -top-1 right-2 sm:right-4" aria-hidden="true">
            <span className="text-xl sm:text-2xl animate-bounce">🎉</span>
          </div>
        )}
      </div>

      {/* Motivational messages */}
      {currentStreak === 0 && (
        <div className="mt-3 sm:mt-4 p-2.5 sm:p-3 rounded-xl bg-surface-100 dark:bg-surface-800/50 text-xs sm:text-sm text-surface-600 dark:text-surface-400 text-center">
          <span aria-hidden="true">💪</span> Start studying today to begin your streak!
        </div>
      )}
      
      {currentStreak === 7 && (
        <div className="mt-3 sm:mt-4 p-2.5 sm:p-3 rounded-xl bg-gradient-to-r from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 border border-amber-200 dark:border-amber-800/50 text-xs sm:text-sm font-medium text-amber-800 dark:text-amber-200 text-center">
          <span aria-hidden="true">🏆</span> One week streak achieved! Keep the momentum going!
        </div>
      )}

      {currentStreak === 30 && (
        <div className="mt-3 sm:mt-4 p-2.5 sm:p-3 rounded-xl bg-gradient-to-r from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 border border-purple-200 dark:border-purple-800/50 text-xs sm:text-sm font-medium text-purple-800 dark:text-purple-200 text-center">
          <span aria-hidden="true">👑</span> 30-day streak! You're a learning legend!
        </div>
      )}

      {/* Streak calendar preview - small dots showing recent activity */}
      <div className="mt-3 sm:mt-4 flex items-center justify-center gap-1" role="img" aria-label={`${Math.min(currentStreak, 7)} of 7 days completed this week`}>
        {[...Array(7)].map((_, i) => (
          <div
            key={i}
            className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full transition-colors ${
              i < currentStreak % 7 || (currentStreak >= 7 && i === 6)
                ? 'bg-gradient-to-br from-amber-400 to-orange-500'
                : 'bg-surface-200 dark:bg-surface-700'
            }`}
            aria-hidden="true"
          />
        ))}
      </div>
    </article>
  );
}
