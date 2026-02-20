import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { api } from '../lib/api';

const COLORS = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e', '#3b82f6'];

export default function Analytics() {
  const [timeRange, setTimeRange] = useState('30');

  const { data: summary } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => api.getAnalyticsSummary(),
  });

  const { data: streak } = useQuery({
    queryKey: ['analytics-streak'],
    queryFn: () => api.getStreak(),
  });

  const { data: skillsBreakdown } = useQuery({
    queryKey: ['analytics-skills-breakdown'],
    queryFn: () => api.getSkillsBreakdown(),
  });

  const { data: timeline } = useQuery({
    queryKey: ['analytics-timeline', timeRange],
    queryFn: () => api.getProgressTimeline(parseInt(timeRange)),
  });

  const { data: weeklyComparison } = useQuery({
    queryKey: ['analytics-weekly-comparison'],
    queryFn: () => api.getWeeklyComparison(),
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white">Analytics</h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 hidden sm:block">
            Track your learning progress and insights
          </p>
        </div>
        <div className="w-full sm:w-auto">
          <label htmlFor="time-range" className="sr-only">Select time range</label>
          <select
            id="time-range"
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="input w-full sm:w-44"
            aria-label="Time range filter"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" role="region" aria-label="Statistics summary">
        <article className="card p-4 sm:p-5">
          <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">Total Study Time</div>
          <div className="text-2xl sm:text-3xl font-bold text-primary-600 dark:text-primary-400 mt-1 sm:mt-2">
            {summary?.totalHours || 0}h
          </div>
          <div className="text-[10px] sm:text-xs text-surface-400 dark:text-surface-500 mt-0.5 sm:mt-1">
            {summary?.totalMinutes || 0} minutes
          </div>
        </article>

        <article className="card p-4 sm:p-5">
          <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">Sessions</div>
          <div className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white mt-1 sm:mt-2">
            {summary?.totalSessions || 0}
          </div>
          <div className="text-[10px] sm:text-xs text-surface-400 dark:text-surface-500 mt-0.5 sm:mt-1">
            Avg: {summary?.averageDuration || 0} min
          </div>
        </article>

        <article className="card p-4 sm:p-5">
          <div className="flex items-center gap-1 text-xs sm:text-sm text-surface-500 dark:text-surface-400">
            Study Streak 
            <span aria-hidden="true">🔥</span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-accent-orange mt-1 sm:mt-2">
            {streak?.current_streak || 0}
          </div>
          <div className="text-[10px] sm:text-xs text-surface-400 dark:text-surface-500 mt-0.5 sm:mt-1">
            Best: {streak?.longest_streak || 0} days
          </div>
        </article>

        <article className="card p-4 sm:p-5">
          <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">Study Days</div>
          <div className="text-2xl sm:text-3xl font-bold text-accent-emerald mt-1 sm:mt-2">
            {summary?.studyDays || 0}
          </div>
          <div className="text-[10px] sm:text-xs text-surface-400 dark:text-surface-500 mt-0.5 sm:mt-1">
            In selected period
          </div>
        </article>
      </div>

      {/* Progress Timeline */}
      <section className="card p-4 sm:p-6" aria-labelledby="progress-chart-title">
        <h2 id="progress-chart-title" className="text-lg sm:text-xl font-bold text-surface-900 dark:text-white mb-4">
          Study Progress Over Time
        </h2>
        <div className="h-[250px] sm:h-[300px]" role="img" aria-label="Line chart showing study hours over time">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeline} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-surface-200 dark:text-surface-700" />
              <XAxis
                dataKey="date"
                tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                tick={{ fontSize: 11 }}
                stroke="currentColor"
                className="text-surface-500"
              />
              <YAxis 
                tick={{ fontSize: 11 }} 
                stroke="currentColor"
                className="text-surface-500"
                label={{ value: 'Hours', angle: -90, position: 'insideLeft', fontSize: 11, className: 'text-surface-500' }}
              />
              <Tooltip
                labelFormatter={(date) => new Date(date).toLocaleDateString()}
                formatter={(value: number) => [`${value} hours`, 'Study Time']}
                contentStyle={{ 
                  backgroundColor: 'var(--tooltip-bg, #fff)',
                  border: '1px solid var(--tooltip-border, #e2e8f0)',
                  borderRadius: '8px',
                  fontSize: '12px'
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Line
                type="monotone"
                dataKey="hours"
                stroke="#8b5cf6"
                strokeWidth={2}
                dot={{ fill: '#8b5cf6', r: 3 }}
                activeDot={{ r: 5 }}
                name="Study Hours"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Skills Breakdown & Weekly Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <section className="card p-4 sm:p-6" aria-labelledby="skills-breakdown-title">
          <h2 id="skills-breakdown-title" className="text-lg sm:text-xl font-bold text-surface-900 dark:text-white mb-4">
            Time Per Skill
          </h2>
          {skillsBreakdown && skillsBreakdown.length > 0 ? (
            <div className="h-[250px] sm:h-[300px]" role="img" aria-label="Pie chart showing time distribution per skill">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={skillsBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius="70%"
                    label={({ name, hours }) => `${name}: ${hours}h`}
                    labelLine={{ stroke: 'currentColor', className: 'text-surface-400' }}
                  >
                    {skillsBreakdown.map((_: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => `${Math.round(value / 60 * 10) / 10} hours`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-[200px] sm:h-[250px] text-center">
              <div className="w-16 h-16 rounded-full bg-surface-100 dark:bg-surface-800 flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
                </svg>
              </div>
              <p className="text-surface-500 dark:text-surface-400 text-sm">
                No data available yet.
              </p>
              <p className="text-surface-400 dark:text-surface-500 text-xs mt-1">
                Start studying to see your breakdown!
              </p>
            </div>
          )}
        </section>

        {/* Weekly Comparison */}
        <section className="card p-4 sm:p-6" aria-labelledby="weekly-comparison-title">
          <h2 id="weekly-comparison-title" className="text-lg sm:text-xl font-bold text-surface-900 dark:text-white mb-4">
            Planned vs Actual (This Week)
          </h2>
          {weeklyComparison ? (
            <div className="space-y-4">
              <div className="h-[150px] sm:h-[180px]" role="img" aria-label="Bar chart comparing planned vs actual study hours">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[
                      { name: 'Planned', value: weeklyComparison.planned.hours },
                      { name: 'Actual', value: weeklyComparison.actual.hours },
                    ]}
                    margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-surface-200 dark:text-surface-700" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="currentColor" className="text-surface-500" />
                    <YAxis tick={{ fontSize: 11 }} stroke="currentColor" className="text-surface-500" />
                    <Tooltip formatter={(value: number) => `${value} hours`} />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      <Cell fill="#8b5cf6" />
                      <Cell fill="#10b981" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              
              <div className="text-center p-3 sm:p-4 rounded-xl bg-surface-50 dark:bg-surface-800/50">
                <div className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white">
                  {weeklyComparison.percentage}%
                </div>
                <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                  of planned time completed
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-[200px] sm:h-[250px] text-center">
              <div className="w-16 h-16 rounded-full bg-surface-100 dark:bg-surface-800 flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <p className="text-surface-500 dark:text-surface-400 text-sm">
                No timetable created yet.
              </p>
              <p className="text-surface-400 dark:text-surface-500 text-xs mt-1">
                Create a timetable to compare planned vs actual
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Skills Breakdown List */}
      {skillsBreakdown && skillsBreakdown.length > 0 && (
        <section className="card p-4 sm:p-6" aria-labelledby="detailed-breakdown-title">
          <h2 id="detailed-breakdown-title" className="text-lg sm:text-xl font-bold text-surface-900 dark:text-white mb-4">
            Detailed Breakdown
          </h2>
          <ul className="space-y-2" role="list" aria-label="Study time by skill">
            {skillsBreakdown.map((skill: any, index: number) => (
              <li
                key={index}
                className="flex items-center justify-between p-3 sm:p-4 bg-surface-50 dark:bg-surface-800/50 rounded-xl"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-3 h-3 sm:w-4 sm:h-4 rounded-full flex-shrink-0"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    aria-hidden="true"
                  />
                  <span className="font-medium text-sm sm:text-base text-surface-900 dark:text-white truncate">
                    {skill.name}
                  </span>
                </div>
                <div className="text-right flex-shrink-0 ml-4">
                  <div className="font-bold text-sm sm:text-base text-surface-900 dark:text-white">{skill.hours}h</div>
                  <div className="text-[10px] sm:text-xs text-surface-500 dark:text-surface-400">{skill.value} min</div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
