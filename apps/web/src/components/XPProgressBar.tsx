import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export default function XPProgressBar() {
  const { data: progress, isLoading } = useQuery({
    queryKey: ['user-progress'],
    queryFn: () => api.getUserProgress(),
  });

  if (isLoading || !progress) {
    return (
      <div className="flex items-center gap-2 sm:gap-3 p-2 sm:p-2.5 rounded-xl bg-surface-100 dark:bg-surface-800/50 animate-pulse" role="status" aria-label="Loading progress">
        <div className="skeleton w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="skeleton h-2.5 w-16 mb-1.5" />
          <div className="skeleton h-1.5 w-full rounded-full" />
        </div>
        <div className="hidden sm:block">
          <div className="skeleton h-3 w-12" />
        </div>
      </div>
    );
  }

  return (
    <div 
      className="flex items-center gap-2 sm:gap-3 p-2 sm:p-2.5 rounded-xl bg-gradient-to-r from-primary-50 to-accent-cyan/10 dark:from-primary-950/50 dark:to-accent-cyan/5 border border-primary-100 dark:border-primary-900/50"
      role="region"
      aria-label="Experience progress"
    >
      {/* Level badge */}
      <div className="relative flex-shrink-0" aria-hidden="true">
        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/25">
          <span className="text-white font-bold text-xs sm:text-sm">{progress.level}</span>
        </div>
        <div className="absolute -top-0.5 -right-0.5 w-3 h-3 sm:w-3.5 sm:h-3.5 bg-accent-amber rounded-full flex items-center justify-center border-2 border-white dark:border-surface-900">
          <span className="text-[6px] sm:text-[7px]">⭐</span>
        </div>
      </div>
      
      {/* Progress info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] sm:text-xs font-semibold text-surface-600 dark:text-surface-300">
            Level {progress.level}
          </span>
          <span className="text-[10px] sm:text-xs font-medium text-surface-500 dark:text-surface-400">
            <span className="hidden xs:inline">{progress.xpInCurrentLevel} / {progress.xpNeededForNext}</span>
            <span className="xs:hidden">{progress.percentToNext}%</span>
          </span>
        </div>
        
        {/* Progress bar */}
        <div 
          className="relative h-1.5 sm:h-2 bg-surface-200 dark:bg-surface-700 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={progress.percentToNext}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${progress.percentToNext}% to next level`}
        >
          <div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary-500 to-accent-cyan rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress.percentToNext}%` }}
          >
            {/* Shimmer effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" style={{ backgroundSize: '200% 100%' }} />
          </div>
        </div>
      </div>

      {/* Total XP - hidden on very small screens */}
      <div className="flex-shrink-0 text-right hidden sm:block">
        <div className="text-xs sm:text-sm font-bold text-primary-600 dark:text-primary-400">
          {progress.totalXp.toLocaleString()}
          <span className="text-[10px] sm:text-xs font-medium ml-0.5">XP</span>
        </div>
      </div>
    </div>
  );
}
