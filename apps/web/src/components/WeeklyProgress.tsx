import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { format, startOfWeek, addDays, isSameDay, parseISO } from 'date-fns';

export default function WeeklyProgress() {
  const today = new Date();
  const weekStart = startOfWeek(today);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const { data: sessions } = useQuery({
    queryKey: ['sessions-week'],
    queryFn: () => api.getSessions({
      from: format(weekStart, 'yyyy-MM-dd'),
      to: format(today, 'yyyy-MM-dd'),
    }),
  });

  // Calculate minutes per day
  const minutesByDay = weekDays.map((day) => {
    const dayStr = format(day, 'yyyy-MM-dd');
    const dayMinutes = (sessions || [])
      .filter((s: any) => s.date === dayStr)
      .reduce((sum: number, s: any) => sum + (s.duration_minutes || 0), 0);
    return {
      day,
      dayName: format(day, 'EEE'),
      date: format(day, 'd'),
      minutes: dayMinutes,
      isToday: isSameDay(day, today),
      isFuture: day > today,
    };
  });

  const maxMinutes = Math.max(...minutesByDay.map((d) => d.minutes), 60);
  const totalMinutes = minutesByDay.reduce((sum, d) => sum + d.minutes, 0);
  const activeDays = minutesByDay.filter((d) => d.minutes > 0).length;
  const avgMinutes = activeDays > 0 ? Math.round(totalMinutes / activeDays) : 0;

  const dailyGoal = 60; // 1 hour goal

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-bold text-surface-900 dark:text-white flex items-center gap-2">
          <span className="text-xl">📊</span> This Week
        </h2>
        <div className="flex items-center gap-4 text-sm">
          <div className="text-center">
            <div className="font-bold text-surface-900 dark:text-white">{Math.round(totalMinutes / 60)}h</div>
            <div className="text-xs text-surface-500 dark:text-surface-400">Total</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-primary-600 dark:text-primary-400">{avgMinutes}m</div>
            <div className="text-xs text-surface-500 dark:text-surface-400">Avg/day</div>
          </div>
        </div>
      </div>

      <div className="flex items-end justify-between gap-2 h-32">
        {minutesByDay.map(({ dayName, date, minutes, isToday, isFuture }) => {
          const height = isFuture ? 0 : Math.max((minutes / maxMinutes) * 100, 4);
          const reachedGoal = minutes >= dailyGoal;

          return (
            <div
              key={dayName}
              className="flex-1 flex flex-col items-center gap-2"
            >
              {/* Bar */}
              <div className="w-full h-24 flex items-end justify-center">
                <div
                  className={`w-full max-w-[32px] rounded-t-lg transition-all duration-500 ${
                    isFuture
                      ? 'bg-surface-100 dark:bg-surface-800'
                      : reachedGoal
                      ? 'bg-gradient-to-t from-accent-emerald to-green-400'
                      : minutes > 0
                      ? 'bg-gradient-to-t from-primary-500 to-primary-400'
                      : 'bg-surface-200 dark:bg-surface-700'
                  }`}
                  style={{ height: `${height}%` }}
                  title={`${dayName}: ${minutes} minutes`}
                />
              </div>
              {/* Minutes label */}
              <span className={`text-xs font-medium ${
                isFuture 
                  ? 'text-surface-300 dark:text-surface-600' 
                  : minutes > 0 
                  ? 'text-surface-700 dark:text-surface-300' 
                  : 'text-surface-400 dark:text-surface-500'
              }`}>
                {isFuture ? '-' : minutes > 0 ? `${minutes}m` : '0'}
              </span>
              {/* Day label */}
              <div className={`text-center ${
                isToday 
                  ? 'px-2 py-0.5 rounded-full bg-primary-100 dark:bg-primary-900/50' 
                  : ''
              }`}>
                <span className={`text-xs font-medium ${
                  isToday 
                    ? 'text-primary-700 dark:text-primary-300' 
                    : isFuture 
                    ? 'text-surface-400 dark:text-surface-500' 
                    : 'text-surface-600 dark:text-surface-400'
                }`}>
                  {dayName}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Goal indicator */}
      <div className="mt-4 pt-4 border-t border-surface-200 dark:border-surface-700 flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-gradient-to-r from-accent-emerald to-green-400" />
          <span className="text-surface-500 dark:text-surface-400">Goal reached (1h+)</span>
        </div>
        <span className="font-medium text-surface-700 dark:text-surface-300">
          {minutesByDay.filter((d) => d.minutes >= dailyGoal).length}/7 days
        </span>
      </div>
    </div>
  );
}

