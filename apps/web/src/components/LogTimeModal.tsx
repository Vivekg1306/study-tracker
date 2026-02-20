import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

interface LogTimeModalProps {
  skillId: string;
  topics: any[];
  onClose: () => void;
}

export default function LogTimeModal({
  skillId,
  topics,
  onClose,
}: LogTimeModalProps) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [minutes, setMinutes] = useState('');
  const [topicId, setTopicId] = useState('');
  const [note, setNote] = useState('');
  const queryClient = useQueryClient();

  const handleClose = () => {
    // Reset form data
    setDate(new Date().toISOString().split('T')[0]);
    setMinutes('');
    setTopicId('');
    setNote('');
    onClose();
  };

  const logSessionMutation = useMutation({
    mutationFn: api.createSession,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions', skillId] });
      queryClient.invalidateQueries({ queryKey: ['progress', skillId] });
      handleClose();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    logSessionMutation.mutate({
      skillId,
      topicId: topicId || null,
      date,
      duration_minutes: parseInt(minutes),
      note: note || undefined,
    });
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900">Log Study Time</h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">
              Date *
            </label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input"
              max={new Date().toISOString().split('T')[0]}
              required
            />
          </div>

          <div>
            <label htmlFor="minutes" className="block text-sm font-medium text-gray-700 mb-1">
              Duration (minutes) *
            </label>
            <input
              id="minutes"
              type="number"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="input"
              placeholder="e.g., 45"
              min="1"
              max="1440"
              required
            />
          </div>

          {topics.length > 0 && (
            <div>
              <label htmlFor="topic" className="block text-sm font-medium text-gray-700 mb-1">
                Topic (Optional)
              </label>
              <select
                id="topic"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="input"
              >
                <option value="">-- No specific topic --</option>
                {topics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="note" className="block text-sm font-medium text-gray-700 mb-1">
              Note (Optional)
            </label>
            <textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="input"
              rows={2}
              placeholder="What did you study?"
            />
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="btn btn-secondary flex-1"
              disabled={logSessionMutation.isPending}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary flex-1"
              disabled={logSessionMutation.isPending}
            >
              {logSessionMutation.isPending ? 'Logging...' : 'Log Time'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


