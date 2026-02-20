import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export default function LearningPlans() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [goal, setGoal] = useState('');
  const [targetDays, setTargetDays] = useState(30);
  const [hoursPerDay, setHoursPerDay] = useState(2);
  const [skillLevel, setSkillLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const queryClient = useQueryClient();

  const { data: plans, isLoading } = useQuery({
    queryKey: ['learning-plans'],
    queryFn: () => api.getLearningPlans(),
  });

  const createPlanMutation = useMutation({
    mutationFn: (data: {
      subject: string;
      days: number;
      hoursPerDay: number;
      currentLevel: string;
    }) => api.createLearningPlan(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['learning-plans'] });
      setShowCreateModal(false);
      setGoal('');
      setTargetDays(30);
      setHoursPerDay(2);
      setSkillLevel('beginner');
    },
  });

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal.trim()) return;
    createPlanMutation.mutate({ 
      subject: goal, 
      days: targetDays, 
      hoursPerDay, 
      currentLevel: skillLevel 
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
            <span aria-hidden="true">🎯</span> AI Learning Plans
          </h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 hidden sm:block">
            Let AI create personalized study plans for your goals
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary w-full sm:w-auto"
          aria-label="Create new learning plan"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Create Plan
        </button>
      </div>

      {/* Plans List */}
      {isLoading ? (
        <div className="flex justify-center py-12" role="status" aria-label="Loading plans">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-10 w-10 border-2 border-surface-200 dark:border-surface-700 border-t-primary-600" />
            <p className="mt-3 text-sm text-surface-500 dark:text-surface-400">Loading plans...</p>
          </div>
        </div>
      ) : plans && plans.length > 0 ? (
        <ul className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3" role="list" aria-label="Learning plans">
          {plans.map((plan: any) => (
            <li key={plan.id}>
              <button
                className="card p-4 sm:p-5 w-full text-left hover:shadow-lg dark:hover:shadow-xl transition-all hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-surface-900"
                onClick={() => (window.location.href = `/learning-plans/${plan.id}`)}
                aria-label={`View ${plan.goal} plan`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <h3 className="text-base sm:text-lg font-semibold text-surface-900 dark:text-white line-clamp-2">
                    {plan.goal}
                  </h3>
                  <span
                    className={`badge flex-shrink-0 ${
                      plan.status === 'active'
                        ? 'badge-success'
                        : plan.status === 'completed'
                        ? 'badge-info'
                        : 'bg-surface-100 dark:bg-surface-700 text-surface-700 dark:text-surface-300'
                    }`}
                  >
                    {plan.status}
                  </span>
                </div>

                <div className="space-y-1 text-xs sm:text-sm text-surface-500 dark:text-surface-400">
                  <div className="flex items-center flex-wrap gap-x-3 gap-y-1">
                    <span className="flex items-center gap-1">
                      <span aria-hidden="true">📅</span> {plan.target_days} days
                    </span>
                    <span className="flex items-center gap-1">
                      <span aria-hidden="true">⏱️</span> {plan.hours_per_day}h/day
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span aria-hidden="true">📚</span> Level: {plan.skill_level}
                  </div>
                </div>

                {plan.progress !== undefined && (
                  <div className="mt-4 pt-4 border-t border-surface-200 dark:border-surface-700">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-xs text-surface-500 dark:text-surface-400">Progress</span>
                      <span className="text-xs font-semibold text-primary-600 dark:text-primary-400">
                        {plan.progress}%
                      </span>
                    </div>
                    <div className="progress-bar">
                      <div
                        className="progress-bar-fill bg-gradient-to-r from-primary-500 to-accent-cyan"
                        style={{ width: `${plan.progress}%` }}
                      />
                    </div>
                  </div>
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="card p-8 sm:p-12 text-center">
          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 rounded-full bg-surface-100 dark:bg-surface-800 flex items-center justify-center">
            <span className="text-3xl sm:text-4xl" aria-hidden="true">🎯</span>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold text-surface-900 dark:text-white mb-2">
            No Learning Plans Yet
          </h2>
          <p className="text-sm text-surface-500 dark:text-surface-400 mb-6 max-w-sm mx-auto">
            Create your first AI-powered learning plan to get started!
          </p>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            Create Your First Plan
          </button>
        </div>
      )}

      {/* Create Plan Modal */}
      {showCreateModal && (
        <div 
          className="modal-overlay" 
          onClick={() => setShowCreateModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-plan-title"
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="create-plan-title" className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-white mb-4 flex items-center gap-2">
              <span aria-hidden="true">🎯</span> Create Learning Plan
            </h2>

            <form onSubmit={handleCreatePlan} className="space-y-4">
              <div>
                <label htmlFor="goal" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  What do you want to learn?
                </label>
                <textarea
                  id="goal"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="e.g., I want to learn React in 30 days"
                  className="input resize-none"
                  rows={3}
                  required
                  aria-required="true"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="target-days" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                    Target Days
                  </label>
                  <input
                    id="target-days"
                    type="number"
                    value={targetDays}
                    onChange={(e) => setTargetDays(parseInt(e.target.value))}
                    min={1}
                    max={365}
                    className="input"
                    required
                    aria-required="true"
                  />
                </div>

                <div>
                  <label htmlFor="hours-per-day" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                    Hours/Day
                  </label>
                  <input
                    id="hours-per-day"
                    type="number"
                    value={hoursPerDay}
                    onChange={(e) => setHoursPerDay(parseInt(e.target.value))}
                    min={1}
                    max={24}
                    step={0.5}
                    className="input"
                    required
                    aria-required="true"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="skill-level" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Your Current Level
                </label>
                <select
                  id="skill-level"
                  value={skillLevel}
                  onChange={(e) =>
                    setSkillLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')
                  }
                  className="input"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div className="p-3 rounded-xl bg-primary-50 dark:bg-primary-950/30 border border-primary-200 dark:border-primary-800/50">
                <p className="text-sm text-primary-800 dark:text-primary-200">
                  <span aria-hidden="true">🤖</span> AI will generate a detailed roadmap, daily schedule, and resource
                  recommendations based on your goals!
                </p>
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createPlanMutation.isPending}
                  className="btn btn-primary flex-1"
                  aria-busy={createPlanMutation.isPending}
                >
                  {createPlanMutation.isPending ? (
                    <>
                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Generating...
                    </>
                  ) : (
                    'Generate Plan'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
