import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';

interface MarkCompleteModalProps {
  topic: any;
  onClose: () => void;
}

export default function MarkCompleteModal({
  topic,
  onClose,
}: MarkCompleteModalProps) {
  const { skillId } = useParams<{ skillId: string }>();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [minutes, setMinutes] = useState('');
  const [note, setNote] = useState('');
  const [logTime, setLogTime] = useState(false);
  const queryClient = useQueryClient();

  const handleClose = () => {
    // Reset form data
    setDate(new Date().toISOString().split('T')[0]);
    setMinutes('');
    setNote('');
    setLogTime(false);
    onClose();
  };

  const completeTopicMutation = useMutation({
    mutationFn: (data: { date: string; duration_minutes?: number; note?: string }) =>
      api.completeTopic(topic.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topics', skillId] });
      queryClient.invalidateQueries({ queryKey: ['progress', skillId] });
      if (logTime) {
        queryClient.invalidateQueries({ queryKey: ['sessions', skillId] });
      }
      handleClose();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    completeTopicMutation.mutate({
      date,
      duration_minutes: logTime && minutes ? parseInt(minutes) : undefined,
      note: note || undefined,
    });
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900">Mark Topic Complete</h2>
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

        <div className="mb-4 p-3 bg-primary-50 rounded-lg">
          <p className="font-medium text-primary-900">{topic.title}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">
              Completion Date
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

          <div className="flex items-center">
            <input
              id="logTime"
              type="checkbox"
              checked={logTime}
              onChange={(e) => setLogTime(e.target.checked)}
              className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
            />
            <label htmlFor="logTime" className="ml-2 text-sm text-gray-700">
              Also log time spent
            </label>
          </div>

          {logTime && (
            <>
              <div>
                <label htmlFor="minutes" className="block text-sm font-medium text-gray-700 mb-1">
                  Duration (minutes)
                </label>
                <input
                  id="minutes"
                  type="number"
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  className="input"
                  placeholder="e.g., 90"
                  min="1"
                  max="1440"
                  required={logTime}
                />
              </div>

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
                  placeholder="Any notes?"
                />
              </div>
            </>
          )}

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="btn btn-secondary flex-1"
              disabled={completeTopicMutation.isPending}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary flex-1"
              disabled={completeTopicMutation.isPending}
            >
              {completeTopicMutation.isPending ? 'Marking...' : 'Mark Complete'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


