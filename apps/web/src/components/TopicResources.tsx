import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

interface TopicResourcesProps {
  topicId: string;
  topicTitle: string;
}

export default function TopicResources({ topicId, topicTitle }: TopicResourcesProps) {
  const queryClient = useQueryClient();
  const [showAddResource, setShowAddResource] = useState(false);
  const [resourceType, setResourceType] = useState('youtube');
  const [resourceTitle, setResourceTitle] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');
  const [duration, setDuration] = useState('');

  const { data: resources = [], isLoading } = useQuery({
    queryKey: ['resources', topicId],
    queryFn: () => api.getTopicResources(topicId),
  });

  const createResourceMutation = useMutation({
    mutationFn: (resource: any) => api.createResource(resource),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resources', topicId] });
      setShowAddResource(false);
      setResourceTitle('');
      setResourceUrl('');
      setDuration('');
    },
  });

  const updateProgressMutation = useMutation({
    mutationFn: ({ resourceId, progress }: any) => 
      api.updateResourceProgress(resourceId, progress),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resources', topicId] });
    },
  });

  const handleAddResource = () => {
    if (!resourceTitle || !resourceUrl) return;
    
    createResourceMutation.mutate({
      topic_id: topicId,
      type: resourceType,
      title: resourceTitle,
      url: resourceUrl,
      duration,
    });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'youtube': return '📺';
      case 'udemy': return '🎓';
      case 'coursera': return '📚';
      case 'article': return '📄';
      case 'documentation': return '📖';
      case 'book': return '📕';
      default: return '🔗';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'youtube': return 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200';
      case 'udemy': return 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200';
      case 'coursera': return 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200';
      case 'article': return 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200';
      case 'documentation': return 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200';
      case 'book': return 'bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200';
      default: return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
    }
  };

  if (isLoading) {
    return <div className="text-center py-4 text-gray-500 dark:text-gray-400">Loading resources...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          📚 Learning Resources for {topicTitle}
        </h3>
        <button
          onClick={() => setShowAddResource(!showAddResource)}
          className="btn btn-secondary btn-sm"
        >
          {showAddResource ? 'Cancel' : '+ Add Resource'}
        </button>
      </div>

      {showAddResource && (
        <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                Resource Type
              </label>
              <select
                className="input w-full"
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value)}
              >
                <option value="youtube">YouTube Video</option>
                <option value="udemy">Udemy Course</option>
                <option value="coursera">Coursera Course</option>
                <option value="article">Article</option>
                <option value="documentation">Documentation</option>
                <option value="book">Book</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                Title
              </label>
              <input
                type="text"
                className="input w-full"
                value={resourceTitle}
                onChange={(e) => setResourceTitle(e.target.value)}
                placeholder="Resource title"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                URL
              </label>
              <input
                type="url"
                className="input w-full"
                value={resourceUrl}
                onChange={(e) => setResourceUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                Duration (optional)
              </label>
              <input
                type="text"
                className="input w-full"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g., 45 min, 3 hours, 10 weeks"
              />
            </div>
            <button
              onClick={handleAddResource}
              className="btn btn-primary w-full"
              disabled={createResourceMutation.isPending || !resourceTitle || !resourceUrl}
            >
              {createResourceMutation.isPending ? 'Adding...' : 'Add Resource'}
            </button>
          </div>
        </div>
      )}

      {resources.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          No resources yet. Add learning materials to track your progress!
        </div>
      ) : (
        <div className="space-y-3">
          {resources.map((resource: any) => (
            <div
              key={resource.id}
              className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-2xl">{getTypeIcon(resource.type)}</span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getTypeColor(resource.type)}`}>
                      {resource.type}
                    </span>
                    {resource.is_free && (
                      <span className="px-2 py-1 rounded text-xs font-medium bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200">
                        FREE
                      </span>
                    )}
                    {resource.ai_suggested && (
                      <span className="px-2 py-1 rounded text-xs font-medium bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200">
                        🤖 AI Suggested
                      </span>
                    )}
                  </div>
                  <h4 className="font-medium text-gray-900 dark:text-white mb-1">
                    {resource.title}
                  </h4>
                  {resource.duration && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      ⏱️ {resource.duration}
                    </p>
                  )}
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                  >
                    Open Resource →
                  </a>
                </div>
                <div className="ml-4">
                  {resource.progress?.completed ? (
                    <div className="text-center">
                      <div className="text-2xl">✅</div>
                      <div className="text-xs text-green-600 dark:text-green-400 font-medium">
                        Completed
                      </div>
                    </div>
                  ) : (
                    <div className="text-center">
                      <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                        {resource.progress?.progress_percentage || 0}%
                      </div>
                      <button
                        onClick={() => {
                          const newProgress = Math.min(100, (resource.progress?.progress_percentage || 0) + 25);
                          updateProgressMutation.mutate({
                            resourceId: resource.id,
                            progress: {
                              progress_percentage: newProgress,
                              completed: newProgress === 100,
                            },
                          });
                        }}
                        className="btn btn-secondary btn-sm"
                      >
                        +25%
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

