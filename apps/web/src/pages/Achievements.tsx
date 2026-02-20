import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import StreakDisplay from '../components/StreakDisplay';

export default function Achievements() {
  const queryClient = useQueryClient();

  const { data: achievements, isLoading } = useQuery({
    queryKey: ['achievements'],
    queryFn: () => api.getAchievements(),
  });

  const { data: progress } = useQuery({
    queryKey: ['user-progress'],
    queryFn: () => api.getUserProgress(),
  });

  const checkAchievementsMutation = useMutation({
    mutationFn: () => api.checkAchievements(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['user-progress'] });
    },
  });

  const earned = achievements?.filter((a: any) => a.earned) || [];
  const locked = achievements?.filter((a: any) => !a.earned) || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white">Achievements</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 hidden sm:block">
            Track your milestones and earn rewards
          </p>
        </div>
        <button
          onClick={() => checkAchievementsMutation.mutate()}
          className="btn btn-primary w-full sm:w-auto"
          disabled={checkAchievementsMutation.isPending}
          aria-busy={checkAchievementsMutation.isPending}
        >
          {checkAchievementsMutation.isPending ? (
            <>
              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Checking...
            </>
          ) : (
            'Check for New Achievements'
          )}
        </button>
      </div>

      {/* Progress Overview - 2 equal columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" role="region" aria-label="Progress overview">
        {/* Level Progress Card */}
        <div className="card p-5">
          {progress ? (
            <div className="flex items-center gap-4">
              {/* Level badge */}
              <div className="relative flex-shrink-0">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/25">
                  <span className="text-white font-bold text-lg">{progress.level}</span>
                </div>
                <div className="absolute -top-1 -right-1 w-5 h-5 bg-accent-amber rounded-full flex items-center justify-center border-2 border-white dark:border-surface-900">
                  <span className="text-[8px]">⭐</span>
                </div>
              </div>
              
              {/* Progress info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-surface-900 dark:text-white">
                    Level {progress.level}
                  </span>
                  <span className="text-sm font-bold text-primary-600 dark:text-primary-400">
                    {progress.totalXp.toLocaleString()} XP
                  </span>
                </div>
                
                {/* Progress bar */}
                <div className="relative h-3 bg-surface-200 dark:bg-surface-700 rounded-full overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary-500 to-accent-cyan rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${progress.percentToNext}%` }}
                  />
                </div>
                
                <div className="flex justify-between mt-1.5 text-xs text-surface-500 dark:text-surface-400">
                  <span>{progress.xpInCurrentLevel} / {progress.xpNeededForNext} XP</span>
                  <span>{progress.percentToNext}% to Level {progress.level + 1}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="animate-pulse flex items-center gap-4">
              <div className="skeleton w-14 h-14 rounded-xl" />
              <div className="flex-1">
                <div className="skeleton h-4 w-24 mb-2" />
                <div className="skeleton h-3 w-full rounded-full" />
              </div>
            </div>
          )}
        </div>
        
        {/* Streak Display */}
        <StreakDisplay />
      </div>

      {/* Stats Card */}
      <section className="card p-5" aria-labelledby="stats-title">
        <h2 id="stats-title" className="sr-only">Achievement Statistics</h2>
        <div className="grid grid-cols-3 gap-4 sm:gap-8 text-center">
          <div className="space-y-1">
            <div className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white">{earned.length}</div>
            <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400 font-medium">Earned</div>
          </div>
          <div className="space-y-1">
            <div className="text-2xl sm:text-3xl font-bold text-surface-400 dark:text-surface-500">{locked.length}</div>
            <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400 font-medium">Locked</div>
          </div>
          <div className="space-y-1">
            <div className="text-2xl sm:text-3xl font-bold text-primary-600 dark:text-primary-400">
              {Math.round((earned.length / (achievements?.length || 1)) * 100)}%
            </div>
            <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400 font-medium">Complete</div>
          </div>
        </div>
      </section>

      {/* Earned Achievements */}
      {earned.length > 0 && (
        <section aria-labelledby="earned-title">
          <h2 id="earned-title" className="text-lg sm:text-xl font-bold text-surface-900 dark:text-white mb-4 flex items-center gap-2">
            Earned Achievements
            <span aria-hidden="true">🏆</span>
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4" role="list">
            {earned.map((achievement: any) => (
              <li key={achievement.id}>
                <article
                  className="card p-4 sm:p-5 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 border-amber-200 dark:border-amber-800/50 relative overflow-hidden h-full"
                >
                  <div className="absolute top-0 right-0 w-20 h-20 bg-amber-200 dark:bg-amber-800 opacity-20 rounded-full -mr-10 -mt-10" aria-hidden="true" />
                  
                  <div className="relative">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <span className="text-3xl sm:text-4xl flex-shrink-0" role="img" aria-label={achievement.name}>{achievement.icon}</span>
                      <span className="badge badge-warning flex-shrink-0">
                        +{achievement.xp_reward} XP
                      </span>
                    </div>

                    <h3 className="font-bold text-base sm:text-lg text-surface-900 dark:text-white mb-1">
                      {achievement.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-400 mb-3 line-clamp-2">
                      {achievement.description}
                    </p>
                    
                    <time className="text-[10px] sm:text-xs text-surface-500 dark:text-surface-400 flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      Earned {new Date(achievement.earnedAt).toLocaleDateString()}
                    </time>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Locked Achievements */}
      {locked.length > 0 && (
        <section aria-labelledby="locked-title">
          <h2 id="locked-title" className="text-lg sm:text-xl font-bold text-surface-900 dark:text-white mb-4 flex items-center gap-2">
            Locked Achievements
            <span aria-hidden="true">🔒</span>
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4" role="list">
            {locked.map((achievement: any) => (
              <li key={achievement.id}>
                <article
                  className="card p-4 sm:p-5 bg-surface-50 dark:bg-surface-800/50 border-surface-200 dark:border-surface-700 opacity-75 hover:opacity-100 transition-opacity h-full"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <span className="text-3xl sm:text-4xl grayscale flex-shrink-0" role="img" aria-label={`${achievement.name} (locked)`}>
                      {achievement.icon}
                    </span>
                    <span className="badge bg-surface-200 dark:bg-surface-700 text-surface-600 dark:text-surface-400 flex-shrink-0">
                      +{achievement.xp_reward} XP
                    </span>
                  </div>

                  <h3 className="font-bold text-base sm:text-lg text-surface-700 dark:text-surface-300 mb-1">
                    {achievement.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400 line-clamp-2">
                    {achievement.description}
                  </p>
                </article>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Loading state */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4" role="status" aria-label="Loading achievements">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="card p-4 sm:p-5 animate-pulse">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="skeleton w-10 h-10 sm:w-12 sm:h-12 rounded-lg" />
                <div className="skeleton w-14 h-5 rounded-full" />
              </div>
              <div className="skeleton h-4 sm:h-5 w-3/4 mb-2" />
              <div className="skeleton h-3 sm:h-4 w-full mb-1" />
              <div className="skeleton h-3 sm:h-4 w-2/3" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
