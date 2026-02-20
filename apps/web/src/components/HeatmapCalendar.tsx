import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { format, subDays, startOfWeek, addDays, isSameDay } from 'date-fns';

interface HeatmapCalendarProps {
  days?: number;
}

export default function HeatmapCalendar({ days = 365 }: HeatmapCalendarProps) {
  const { data: sessions } = useQuery({
    queryKey: ['sessions-heatmap'],
    queryFn: () => api.getSessions({
      from: format(subDays(new Date(), days), 'yyyy-MM-dd'),
      to: format(new Date(), 'yyyy-MM-dd'),
    }),
  });

  // Calculate study minutes per day
  const studyByDay: Record<string, number> = {};
  sessions?.forEach((session: any) => {
    const date = session.date;
    studyByDay[date] = (studyByDay[date] || 0) + (session.duration_minutes || 0);
  });

  // Get intensity level (0-4) based on study minutes
  const getIntensity = (minutes: number): number => {
    if (minutes === 0) return 0;
    if (minutes < 30) return 1;
    if (minutes < 60) return 2;
    if (minutes < 120) return 3;
    return 4;
  };

  const getColor = (intensity: number): string => {
    const colors = [
      'bg-surface-100 dark:bg-surface-800',
      'bg-primary-200 dark:bg-primary-900',
      'bg-primary-400 dark:bg-primary-700',
      'bg-primary-500 dark:bg-primary-600',
      'bg-primary-600 dark:bg-primary-500',
    ];
    return colors[intensity];
  };

  // Generate calendar data
  const today = new Date();
  const startDate = subDays(today, days);
  const weeks: Date[][] = [];
  
  let currentDate = startOfWeek(startDate);
  while (currentDate <= today) {
    const week: Date[] = [];
    for (let i = 0; i < 7; i++) {
      week.push(addDays(currentDate, i));
    }
    weeks.push(week);
    currentDate = addDays(currentDate, 7);
  }

  // Calculate stats
  const totalMinutes = Object.values(studyByDay).reduce((a, b) => a + b, 0);
  const activeDays = Object.keys(studyByDay).length;
  const currentStreak = calculateStreak(studyByDay);
  const longestStreak = calculateLongestStreak(studyByDay, days);

  function calculateStreak(data: Record<string, number>): number {
    let streak = 0;
    let date = new Date();
    
    while (true) {
      const dateStr = format(date, 'yyyy-MM-dd');
      if (data[dateStr] && data[dateStr] > 0) {
        streak++;
        date = subDays(date, 1);
      } else {
        break;
      }
    }
    return streak;
  }

  function calculateLongestStreak(data: Record<string, number>, totalDays: number): number {
    let longest = 0;
    let current = 0;
    
    for (let i = totalDays; i >= 0; i--) {
      const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
      if (data[date] && data[date] > 0) {
        current++;
        longest = Math.max(longest, current);
      } else {
        current = 0;
      }
    }
    return longest;
  }

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="card p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-surface-900 dark:text-white">Study Activity</h2>
          <p className="text-sm text-surface-500 dark:text-surface-400">
            {activeDays} days active in the last {days} days
          </p>
        </div>
        <div className="flex gap-4 text-sm">
          <div className="text-center">
            <div className="font-bold text-surface-900 dark:text-white">{Math.round(totalMinutes / 60)}h</div>
            <div className="text-xs text-surface-500 dark:text-surface-400">Total</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-accent-orange">{currentStreak}</div>
            <div className="text-xs text-surface-500 dark:text-surface-400">Streak</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-primary-600 dark:text-primary-400">{longestStreak}</div>
            <div className="text-xs text-surface-500 dark:text-surface-400">Best</div>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="overflow-x-auto">
        <div className="inline-block min-w-full">
          {/* Month labels */}
          <div className="flex mb-1 ml-8">
            {MONTHS.map((month, i) => (
              <div key={month} className="flex-1 text-xs text-surface-500 dark:text-surface-400 text-center">
                {i % 2 === 0 ? month : ''}
              </div>
            ))}
          </div>

          <div className="flex">
            {/* Day labels */}
            <div className="flex flex-col gap-[3px] mr-2 text-xs text-surface-500 dark:text-surface-400">
              {DAYS.map((day, i) => (
                <div key={day} className="h-[12px] flex items-center justify-end pr-1" style={{ fontSize: '9px' }}>
                  {i % 2 === 1 ? day.charAt(0) : ''}
                </div>
              ))}
            </div>

            {/* Heatmap grid */}
            <div className="flex gap-[3px]">
              {weeks.map((week, weekIndex) => (
                <div key={weekIndex} className="flex flex-col gap-[3px]">
                  {week.map((day, dayIndex) => {
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const minutes = studyByDay[dateStr] || 0;
                    const intensity = getIntensity(minutes);
                    const isToday = isSameDay(day, today);
                    const isFuture = day > today;

                    return (
                      <div
                        key={dayIndex}
                        className={`w-[12px] h-[12px] rounded-sm transition-colors ${
                          isFuture 
                            ? 'bg-transparent' 
                            : getColor(intensity)
                        } ${isToday ? 'ring-1 ring-primary-500' : ''}`}
                        title={`${format(day, 'MMM d, yyyy')}: ${minutes} minutes`}
                        role="gridcell"
                        aria-label={`${format(day, 'MMMM d, yyyy')}: ${minutes} minutes of study`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center justify-end gap-2 mt-4 text-xs text-surface-500 dark:text-surface-400">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((level) => (
              <div
                key={level}
                className={`w-[12px] h-[12px] rounded-sm ${getColor(level)}`}
                title={`Level ${level}`}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>
    </div>
  );
}

