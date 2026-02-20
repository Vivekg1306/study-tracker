import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { format, subDays, startOfWeek, endOfWeek } from 'date-fns';

export default function StudyStats() {
  const today = new Date();
  const weekStart = startOfWeek(today);
  const weekEnd = endOfWeek(today);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const { data: todaySummary } = useQuery({
    queryKey: ['analytics-summary-today'],
    queryFn: () => api.getAnalyticsSummary({
      from: format(today, 'yyyy-MM-dd'),
      to: format(today, 'yyyy-MM-dd'),
    }),
  });

  const { data: weekSummary } = useQuery({
    queryKey: ['analytics-summary-week'],
    queryFn: () => api.getAnalyticsSummary({
      from: format(weekStart, 'yyyy-MM-dd'),
      to: format(weekEnd, 'yyyy-MM-dd'),
    }),
  });

  const { data: monthSummary } = useQuery({
    queryKey: ['analytics-summary-month'],
    queryFn: () => api.getAnalyticsSummary({
      from: format(monthStart, 'yyyy-MM-dd'),
      to: format(today, 'yyyy-MM-dd'),
    }),
  });

  const { data: streak } = useQuery({
    queryKey: ['streak'],
    queryFn: () => api.getStreak(),
  });

  const stats = [
    {
      label: 'Today',
      value: todaySummary?.totalMinutes || 0,
      unit: 'min',
      icon: '📅',
      color: 'from-primary-500 to-primary-600',
      textColor: 'text-primary-600 dark:text-primary-400',
    },
    {
      label: 'This Week',
      value: Math.round((weekSummary?.totalMinutes || 0) / 60),
      unit: 'hrs',
      icon: '📊',
      color: 'from-accent-cyan to-blue-500',
      textColor: 'text-cyan-600 dark:text-cyan-400',
    },
    {
      label: 'This Month',
      value: Math.round((monthSummary?.totalMinutes || 0) / 60),
      unit: 'hrs',
      icon: '📈',
      color: 'from-accent-emerald to-green-600',
      textColor: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Streak',
      value: streak?.current_streak || 0,
      unit: 'days',
      icon: '🔥',
      color: 'from-orange-500 to-red-500',
      textColor: 'text-orange-600 dark:text-orange-400',
    },
  ];

  // Calculate daily goal progress (2 hours = 120 minutes by default)
  const dailyGoal = 120;
  const dailyProgress = Math.min(((todaySummary?.totalMinutes || 0) / dailyGoal) * 100, 100);

  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-surface-900 dark:text-white flex items-center gap-2">
          <span className="text-xl">📊</span> Study Overview
        </h2>
        <a 
          href="/analytics" 
          className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
        >
          View details →
        </a>
      </div>

      {/* Daily Progress Ring */}
      <div className="flex items-center gap-4 mb-6 p-4 rounded-xl bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-900/30 dark:to-primary-800/20">
        <div className="relative w-20 h-20 flex-shrink-0">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              className="text-surface-200 dark:text-surface-700"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              strokeDasharray={`${2 * Math.PI * 40}`}
              strokeDashoffset={`${2 * Math.PI * 40 * (1 - dailyProgress / 100)}`}
              strokeLinecap="round"
              className="text-primary-500"
              style={{ transition: 'stroke-dashoffset 0.5s ease' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-lg font-bold text-primary-600 dark:text-primary-400">
              {Math.round(dailyProgress)}%
            </span>
          </div>
        </div>
        <div>
          <p className="font-semibold text-surface-900 dark:text-white">Daily Goal</p>
          <p className="text-sm text-surface-600 dark:text-surface-400">
            {todaySummary?.totalMinutes || 0} / {dailyGoal} minutes
          </p>
          <p className="text-xs text-primary-600 dark:text-primary-400 mt-1">
            {dailyProgress >= 100 
              ? '🎉 Goal achieved!' 
              : `${dailyGoal - (todaySummary?.totalMinutes || 0)} min to go`
            }
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="p-3 rounded-xl bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-700"
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg">{stat.icon}</span>
              <span className="text-xs text-surface-500 dark:text-surface-400 font-medium">
                {stat.label}
              </span>
            </div>
            <div className={`text-2xl font-bold ${stat.textColor}`}>
              {stat.value}
              <span className="text-sm font-normal text-surface-500 dark:text-surface-400 ml-1">
                {stat.unit}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Sessions today */}
      <div className="mt-4 pt-4 border-t border-surface-200 dark:border-surface-700">
        <div className="flex items-center justify-between text-sm">
          <span className="text-surface-500 dark:text-surface-400">Sessions today</span>
          <span className="font-medium text-surface-900 dark:text-white">
            {todaySummary?.totalSessions || 0} sessions
          </span>
        </div>
      </div>
    </div>
  );
}

