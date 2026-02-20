import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

interface SkillCardProps {
  skill: {
    id: string;
    title: string;
    description?: string;
  };
}

export default function SkillCard({ skill }: SkillCardProps) {
  const { data: progress } = useQuery({
    queryKey: ['progress', skill.id],
    queryFn: () => api.getSkillProgress(skill.id),
  });

  const percentComplete = progress?.percentComplete || 0;
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentComplete / 100) * circumference;

  // Determine progress color based on completion
  const getProgressColor = () => {
    if (percentComplete >= 80) return { from: 'from-accent-emerald', to: 'to-accent-cyan', stroke: '#10b981' };
    if (percentComplete >= 50) return { from: 'from-primary-500', to: 'to-accent-cyan', stroke: '#8b5cf6' };
    if (percentComplete >= 25) return { from: 'from-accent-amber', to: 'to-accent-orange', stroke: '#f59e0b' };
    return { from: 'from-surface-400', to: 'to-surface-500', stroke: '#94a3b8' };
  };

  const colors = getProgressColor();

  return (
    <div className="card card-interactive p-6 group">
      {/* Gradient overlay on hover */}
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary-500/5 to-accent-cyan/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      
      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1 min-w-0 pr-4">
            <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-1 truncate group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
              {skill.title}
            </h3>
            {skill.description && (
              <p className="text-sm text-surface-500 dark:text-surface-400 line-clamp-2">
                {skill.description}
              </p>
            )}
          </div>
          
          {/* Circular progress */}
          <div className="flex-shrink-0 relative">
            <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 80 80">
              {/* Background circle */}
              <circle
                cx="40"
                cy="40"
                r={radius}
                className="stroke-surface-200 dark:stroke-surface-700"
                strokeWidth="6"
                fill="none"
              />
              {/* Progress circle with gradient */}
              <defs>
                <linearGradient id={`progress-gradient-${skill.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={colors.stroke} />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>
              <circle
                cx="40"
                cy="40"
                r={radius}
                stroke={`url(#progress-gradient-${skill.id})`}
                strokeWidth="6"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-500 ease-out"
              />
            </svg>
            {/* Percentage text */}
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-base font-bold text-surface-900 dark:text-white">
                {percentComplete}%
              </span>
            </div>
          </div>
        </div>

        {progress && (
          <div className="mt-4 pt-4 border-t border-surface-200 dark:border-surface-700/50">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-surface-400 dark:text-surface-500">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-xs font-medium">Time Spent</span>
                </div>
                <div className="font-semibold text-surface-900 dark:text-white">
                  {Math.round(progress.minutesSpent / 60)}h {progress.minutesSpent % 60}m
                </div>
              </div>
              {progress.etaDays !== null && (
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-surface-400 dark:text-surface-500">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-xs font-medium">ETA</span>
                  </div>
                  <div className="font-semibold text-surface-900 dark:text-white">
                    {progress.etaDays} days
                  </div>
                </div>
              )}
            </div>
            
            {/* Progress bar */}
            <div className="mt-4">
              <div className="progress-bar">
                <div 
                  className={`progress-bar-fill bg-gradient-to-r ${colors.from} ${colors.to}`}
                  style={{ width: `${percentComplete}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Arrow indicator */}
        <div className="absolute top-1/2 right-0 -translate-y-1/2 translate-x-2 opacity-0 group-hover:opacity-100 group-hover:translate-x-4 transition-all duration-300">
          <svg className="w-5 h-5 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </div>
  );
}
