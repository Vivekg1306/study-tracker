import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import PomodoroTimer from './PomodoroTimer';

interface QuickActionsProps {
  onStartStudy?: () => void;
  onLogSession?: () => void;
}

export default function QuickActions({ onStartStudy, onLogSession }: QuickActionsProps) {
  const [showPomodoro, setShowPomodoro] = useState(false);
  const [selectedSkillId, setSelectedSkillId] = useState<string | undefined>();

  const { data: skills } = useQuery({
    queryKey: ['skills'],
    queryFn: api.getSkills,
  });

  const { data: todaySummary } = useQuery({
    queryKey: ['analytics-summary-today'],
    queryFn: () => api.getAnalyticsSummary({
      from: new Date().toISOString().split('T')[0],
      to: new Date().toISOString().split('T')[0],
    }),
  });

  const actions = [
    {
      id: 'pomodoro',
      label: 'Start Pomodoro',
      icon: '🍅',
      color: 'from-red-500 to-orange-500',
      onClick: () => setShowPomodoro(true),
    },
    {
      id: 'quick-log',
      label: 'Log Session',
      icon: '📝',
      color: 'from-primary-500 to-primary-600',
      onClick: onLogSession,
    },
    {
      id: 'flashcards',
      label: 'Review Cards',
      icon: '🗂️',
      color: 'from-accent-cyan to-blue-500',
      onClick: () => window.location.href = '/flashcards',
    },
    {
      id: 'quiz',
      label: 'Take Quiz',
      icon: '❓',
      color: 'from-accent-emerald to-green-600',
      onClick: () => {
        if (skills && skills.length > 0) {
          window.location.href = `/skills/${skills[0].id}/quiz`;
        }
      },
    },
  ];

  return (
    <>
      <div className="card p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-surface-900 dark:text-white flex items-center gap-2">
            <span className="text-xl">⚡</span> Quick Actions
          </h2>
          <div className="text-right">
            <div className="text-sm font-semibold text-surface-900 dark:text-white">
              {todaySummary?.totalMinutes || 0} min
            </div>
            <div className="text-xs text-surface-500 dark:text-surface-400">today</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {actions.map((action) => (
            <button
              key={action.id}
              onClick={action.onClick}
              className={`p-4 rounded-xl bg-gradient-to-br ${action.color} text-white shadow-lg hover:shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98] group`}
            >
              <div className="text-2xl mb-2 group-hover:scale-110 transition-transform">
                {action.icon}
              </div>
              <div className="text-sm font-medium">{action.label}</div>
            </button>
          ))}
        </div>

        {/* Skill selector for Pomodoro */}
        {skills && skills.length > 0 && (
          <div className="mt-4">
            <label className="block text-xs font-medium text-surface-500 dark:text-surface-400 mb-2">
              Link sessions to skill:
            </label>
            <select
              value={selectedSkillId || ''}
              onChange={(e) => setSelectedSkillId(e.target.value || undefined)}
              className="input text-sm"
            >
              <option value="">-- Select skill --</option>
              {skills.map((skill: any) => (
                <option key={skill.id} value={skill.id}>
                  {skill.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {showPomodoro && (
        <PomodoroTimer
          skillId={selectedSkillId}
          onClose={() => setShowPomodoro(false)}
          onComplete={(minutes) => {
            console.log(`Completed ${minutes} minutes of study`);
          }}
        />
      )}
    </>
  );
}

