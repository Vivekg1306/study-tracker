import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

interface Goal {
  id: string;
  title: string;
  type: 'daily' | 'weekly' | 'monthly' | 'custom';
  target: number;
  current: number;
  unit: 'minutes' | 'sessions' | 'skills' | 'flashcards';
  createdAt: string;
  deadline?: string;
}

export default function GoalTracker() {
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [newGoal, setNewGoal] = useState({
    title: '',
    type: 'weekly' as Goal['type'],
    target: 120,
    unit: 'minutes' as Goal['unit'],
    deadline: '',
  });

  const queryClient = useQueryClient();

  // Get goals from localStorage for now (could be API)
  const { data: goals = [], refetch } = useQuery({
    queryKey: ['goals'],
    queryFn: () => {
      const saved = localStorage.getItem('study-goals');
      return saved ? JSON.parse(saved) : [];
    },
  });

  const { data: summary } = useQuery({
    queryKey: ['analytics-summary-week'],
    queryFn: () => {
      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return api.getAnalyticsSummary({
        from: weekAgo.toISOString().split('T')[0],
        to: now.toISOString().split('T')[0],
      });
    },
  });

  const saveGoals = (newGoals: Goal[]) => {
    localStorage.setItem('study-goals', JSON.stringify(newGoals));
    refetch();
  };

  const addGoal = () => {
    if (!newGoal.title || newGoal.target <= 0) return;

    const goal: Goal = {
      id: Date.now().toString(),
      title: newGoal.title,
      type: newGoal.type,
      target: newGoal.target,
      current: 0,
      unit: newGoal.unit,
      createdAt: new Date().toISOString(),
      deadline: newGoal.deadline || undefined,
    };

    saveGoals([...goals, goal]);
    setShowAddGoal(false);
    setNewGoal({
      title: '',
      type: 'weekly',
      target: 120,
      unit: 'minutes',
      deadline: '',
    });
  };

  const deleteGoal = (id: string) => {
    saveGoals(goals.filter((g: Goal) => g.id !== id));
  };

  // Calculate current progress for goals
  const getProgress = (goal: Goal): number => {
    switch (goal.unit) {
      case 'minutes':
        return summary?.totalMinutes || 0;
      case 'sessions':
        return summary?.totalSessions || 0;
      default:
        return goal.current;
    }
  };

  const getUnitLabel = (unit: Goal['unit']): string => {
    switch (unit) {
      case 'minutes':
        return 'min';
      case 'sessions':
        return 'sessions';
      case 'skills':
        return 'skills';
      case 'flashcards':
        return 'cards';
      default:
        return unit;
    }
  };

  const PRESET_GOALS = [
    { title: 'Study 2 hours daily', type: 'daily', target: 120, unit: 'minutes' },
    { title: 'Complete 3 study sessions daily', type: 'daily', target: 3, unit: 'sessions' },
    { title: 'Study 10 hours this week', type: 'weekly', target: 600, unit: 'minutes' },
    { title: 'Review 50 flashcards weekly', type: 'weekly', target: 50, unit: 'flashcards' },
    { title: 'Study 40 hours this month', type: 'monthly', target: 2400, unit: 'minutes' },
  ];

  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-surface-900 dark:text-white flex items-center gap-2">
          <span className="text-xl">🎯</span> Goals
        </h2>
        <button
          onClick={() => setShowAddGoal(true)}
          className="btn btn-sm btn-primary"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Goal
        </button>
      </div>

      {goals.length === 0 ? (
        <div className="text-center py-8">
          <div className="text-4xl mb-3">🎯</div>
          <p className="text-surface-500 dark:text-surface-400 mb-4">
            No goals set yet. Set your first goal!
          </p>
          <button
            onClick={() => setShowAddGoal(true)}
            className="btn btn-outline"
          >
            Create Goal
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {goals.map((goal: Goal) => {
            const current = getProgress(goal);
            const percentage = Math.min((current / goal.target) * 100, 100);
            const isComplete = current >= goal.target;

            return (
              <div
                key={goal.id}
                className={`p-4 rounded-xl border transition-all ${
                  isComplete
                    ? 'bg-accent-emerald/10 dark:bg-accent-emerald/20 border-accent-emerald/30'
                    : 'bg-surface-50 dark:bg-surface-800/50 border-surface-200 dark:border-surface-700'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {isComplete && <span className="text-lg">✅</span>}
                    <div>
                      <h3 className={`font-medium ${
                        isComplete 
                          ? 'text-accent-emerald' 
                          : 'text-surface-900 dark:text-white'
                      }`}>
                        {goal.title}
                      </h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        goal.type === 'daily'
                          ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300'
                          : goal.type === 'weekly'
                          ? 'bg-accent-cyan/20 text-cyan-700 dark:text-cyan-300'
                          : 'bg-accent-emerald/20 text-emerald-700 dark:text-emerald-300'
                      }`}>
                        {goal.type}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteGoal(goal.id)}
                    className="p-1 rounded hover:bg-surface-200 dark:hover:bg-surface-700 text-surface-400 hover:text-red-500 transition-colors"
                    aria-label="Delete goal"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="mt-3">
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-surface-600 dark:text-surface-400">
                      {current} / {goal.target} {getUnitLabel(goal.unit)}
                    </span>
                    <span className={`font-medium ${
                      isComplete 
                        ? 'text-accent-emerald' 
                        : 'text-surface-900 dark:text-white'
                    }`}>
                      {Math.round(percentage)}%
                    </span>
                  </div>
                  <div className="h-2 bg-surface-200 dark:bg-surface-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isComplete 
                          ? 'bg-accent-emerald' 
                          : 'bg-primary-500'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Goal Modal */}
      {showAddGoal && (
        <div className="modal-overlay" onClick={() => setShowAddGoal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-surface-900 dark:text-white">Add Goal</h2>
              <button
                onClick={() => setShowAddGoal(false)}
                className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800"
                aria-label="Close"
              >
                <svg className="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Preset Goals */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                Quick Presets
              </label>
              <div className="flex flex-wrap gap-2">
                {PRESET_GOALS.slice(0, 3).map((preset, idx) => (
                  <button
                    key={idx}
                    onClick={() => setNewGoal({ ...newGoal, ...preset } as any)}
                    className="text-xs px-3 py-1.5 rounded-full bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors"
                  >
                    {preset.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Goal Form */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Goal Title
                </label>
                <input
                  type="text"
                  value={newGoal.title}
                  onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
                  placeholder="e.g., Study 2 hours daily"
                  className="input"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                    Timeframe
                  </label>
                  <select
                    value={newGoal.type}
                    onChange={(e) => setNewGoal({ ...newGoal, type: e.target.value as Goal['type'] })}
                    className="input"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                    Unit
                  </label>
                  <select
                    value={newGoal.unit}
                    onChange={(e) => setNewGoal({ ...newGoal, unit: e.target.value as Goal['unit'] })}
                    className="input"
                  >
                    <option value="minutes">Minutes</option>
                    <option value="sessions">Sessions</option>
                    <option value="skills">Skills</option>
                    <option value="flashcards">Flashcards</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Target Amount
                </label>
                <input
                  type="number"
                  value={newGoal.target}
                  onChange={(e) => setNewGoal({ ...newGoal, target: parseInt(e.target.value) || 0 })}
                  min={1}
                  className="input"
                />
              </div>

              {newGoal.type === 'custom' && (
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                    Deadline
                  </label>
                  <input
                    type="date"
                    value={newGoal.deadline}
                    onChange={(e) => setNewGoal({ ...newGoal, deadline: e.target.value })}
                    className="input"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAddGoal(false)}
                className="btn btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={addGoal}
                disabled={!newGoal.title || newGoal.target <= 0}
                className="btn btn-primary flex-1"
              >
                Add Goal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

