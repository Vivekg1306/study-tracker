import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

interface CreateTopicModalProps {
  skillId: string;
  onClose: () => void;
}

export default function CreateTopicModal({
  skillId,
  onClose,
}: CreateTopicModalProps) {
  const [title, setTitle] = useState('');
  const [estMinutes, setEstMinutes] = useState('');
  const queryClient = useQueryClient();

  // Get topics to find roadmap
  const { data: topics } = useQuery({
    queryKey: ['topics', skillId],
    queryFn: () => api.getSkillTopics(skillId),
  });

  const createTopicMutation = useMutation({
    mutationFn: async (data: { title: string; est_minutes: number }) => {
      // Find first roadmap or create one
      // For simplicity, we'll assume roadmap exists (checked in parent)
      // We need to get roadmap ID from topics
      const roadmapId = topics?.[0]?.roadmap_id;
      
      if (!roadmapId) {
        // Create roadmap first
        const roadmap = await api.createRoadmap(skillId, { title: 'Main Roadmap' });
        return api.createTopic(roadmap.id, data);
      }
      
      return api.createTopic(roadmapId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topics', skillId] });
      onClose();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createTopicMutation.mutate({
      title,
      est_minutes: estMinutes ? parseInt(estMinutes) : 0,
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900">Add New Topic</h2>
          <button
            onClick={onClose}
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
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
              Topic Name *
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input"
              placeholder="e.g., Object-Oriented Programming"
              required
            />
          </div>

          <div>
            <label htmlFor="estMinutes" className="block text-sm font-medium text-gray-700 mb-1">
              Estimated Time (minutes)
            </label>
            <input
              id="estMinutes"
              type="number"
              value={estMinutes}
              onChange={(e) => setEstMinutes(e.target.value)}
              className="input"
              placeholder="e.g., 120"
              min="0"
            />
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary flex-1"
              disabled={createTopicMutation.isPending}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary flex-1"
              disabled={createTopicMutation.isPending}
            >
              {createTopicMutation.isPending ? 'Adding...' : 'Add Topic'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


