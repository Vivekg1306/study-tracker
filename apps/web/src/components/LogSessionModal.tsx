import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

interface LogSessionModalProps {
  onClose: () => void;
  preselectedSkillId?: string;
  preselectedTopicId?: string;
}

export default function LogSessionModal({
  onClose,
  preselectedSkillId,
  preselectedTopicId,
}: LogSessionModalProps) {
  const today = new Date().toISOString().split('T')[0];
  
  const [formData, setFormData] = useState({
    skillId: preselectedSkillId || '',
    topicId: preselectedTopicId || '',
    date: today,
    duration_minutes: 30,
    note: '',
  });

  const queryClient = useQueryClient();

  const { data: skills } = useQuery({
    queryKey: ['skills'],
    queryFn: api.getSkills,
  });

  const { data: topics } = useQuery({
    queryKey: ['skill-topics', formData.skillId],
    queryFn: () => api.getTopics(formData.skillId),
    enabled: !!formData.skillId,
  });

  const createSessionMutation = useMutation({
    mutationFn: (data: typeof formData) =>
      api.createSession({
        skillId: data.skillId,
        topicId: data.topicId || null,
        date: data.date,
        duration_minutes: data.duration_minutes,
        note: data.note || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['user-progress'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['streak'] });
      onClose();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.skillId || formData.duration_minutes <= 0) return;
    createSessionMutation.mutate(formData);
  };

  const quickDurations = [15, 30, 45, 60, 90, 120];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content max-w-md"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-labelledby="log-session-title"
      >
        <div className="flex items-center justify-between mb-6">
          <h2
            id="log-session-title"
            className="text-xl font-bold text-surface-900 dark:text-white flex items-center gap-2"
          >
            <span className="text-2xl">📝</span> Log Study Session
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800"
            aria-label="Close"
          >
            <svg
              className="w-5 h-5 text-surface-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Skill Selection */}
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              Skill *
            </label>
            <select
              value={formData.skillId}
              onChange={(e) =>
                setFormData({ ...formData, skillId: e.target.value, topicId: '' })
              }
              className="input"
              required
            >
              <option value="">Select a skill</option>
              {skills?.map((skill: any) => (
                <option key={skill.id} value={skill.id}>
                  {skill.title}
                </option>
              ))}
            </select>
          </div>

          {/* Topic Selection (optional) */}
          {formData.skillId && topics && topics.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                Topic (optional)
              </label>
              <select
                value={formData.topicId}
                onChange={(e) =>
                  setFormData({ ...formData, topicId: e.target.value })
                }
                className="input"
              >
                <option value="">General study</option>
                {topics.map((topic: any) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              Date
            </label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) =>
                setFormData({ ...formData, date: e.target.value })
              }
              max={today}
              className="input"
            />
          </div>

          {/* Duration */}
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              Duration (minutes)
            </label>
            <div className="flex flex-wrap gap-2 mb-3">
              {quickDurations.map((duration) => (
                <button
                  key={duration}
                  type="button"
                  onClick={() =>
                    setFormData({ ...formData, duration_minutes: duration })
                  }
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    formData.duration_minutes === duration
                      ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300 border border-primary-300 dark:border-primary-700'
                      : 'bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400 hover:bg-surface-200 dark:hover:bg-surface-700'
                  }`}
                >
                  {duration >= 60 ? `${duration / 60}h` : `${duration}m`}
                </button>
              ))}
            </div>
            <input
              type="number"
              value={formData.duration_minutes}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  duration_minutes: parseInt(e.target.value) || 0,
                })
              }
              min={1}
              max={480}
              className="input"
              placeholder="Custom duration"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              Notes (optional)
            </label>
            <textarea
              value={formData.note}
              onChange={(e) =>
                setFormData({ ...formData, note: e.target.value })
              }
              rows={3}
              placeholder="What did you learn? Any challenges or wins?"
              className="input"
            />
          </div>

          {/* Submit */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!formData.skillId || formData.duration_minutes <= 0 || createSessionMutation.isPending}
              className="btn btn-primary flex-1"
            >
              {createSessionMutation.isPending ? (
                <>
                  <svg
                    className="animate-spin w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Logging...
                </>
              ) : (
                <>
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  Log Session
                </>
              )}
            </button>
          </div>
        </form>

        {/* XP Indicator */}
        {formData.duration_minutes > 0 && (
          <div className="mt-4 p-3 rounded-xl bg-primary-50 dark:bg-primary-900/30 border border-primary-200 dark:border-primary-800/50 text-center">
            <span className="text-sm text-primary-700 dark:text-primary-300">
              +{Math.floor(formData.duration_minutes / 5)} XP will be earned
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

