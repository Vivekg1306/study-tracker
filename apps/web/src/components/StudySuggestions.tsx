import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

export default function StudySuggestions() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['study-suggestions'],
    queryFn: () => api.getStudySuggestions(),
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  const actMutation = useMutation({
    mutationFn: (suggestionId: string) => api.actOnSuggestion(suggestionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['study-suggestions'] });
    },
  });

  const dismissMutation = useMutation({
    mutationFn: (suggestionId: string) => api.dismissSuggestion(suggestionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['study-suggestions'] });
    },
  });

  if (isLoading) {
    return (
      <div className="card">
        <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">🤖 AI Suggestions</h2>
        <div className="animate-pulse space-y-3">
          <div className="h-16 bg-gray-200 dark:bg-gray-700 rounded"></div>
          <div className="h-16 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    );
  }

  const suggestions = data?.suggestions || [];

  if (suggestions.length === 0) {
    return (
      <div className="card">
        <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">🤖 AI Suggestions</h2>
        <div className="text-center py-8">
          <div className="text-4xl mb-2">✨</div>
          <p className="text-gray-600 dark:text-gray-400">You're all caught up! Keep studying consistently.</p>
        </div>
      </div>
    );
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-50 dark:bg-red-900/20 border-red-500';
      case 'medium':
        return 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-500';
      default:
        return 'bg-blue-50 dark:bg-blue-900/20 border-blue-500';
    }
  };

  const getPriorityIcon = (type: string) => {
    switch (type) {
      case 'review':
        return '📚';
      case 'continue':
        return '➡️';
      case 'new':
        return '✨';
      case 'timing':
        return '⏰';
      case 'weak_area':
        return '💪';
      default:
        return '💡';
    }
  };

  return (
    <div className="card">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">🤖 AI Suggestions</h2>
        <span className="text-sm text-gray-600 dark:text-gray-400">{suggestions.length} suggestions</span>
      </div>

      <div className="space-y-3">
        {suggestions.slice(0, 5).map((suggestion: any) => (
          <div
            key={suggestion.id || Math.random()}
            className={`p-4 rounded-lg border-l-4 ${getPriorityColor(suggestion.priority)}`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="text-xl">{getPriorityIcon(suggestion.type)}</span>
                  <span
                    className={`text-xs font-semibold px-2 py-1 rounded ${
                      suggestion.priority === 'high'
                        ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                        : suggestion.priority === 'medium'
                        ? 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200'
                        : 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200'
                    }`}
                  >
                    {suggestion.priority.toUpperCase()}
                  </span>
                </div>
                <p className="text-sm text-gray-900 dark:text-white mb-2">{suggestion.message}</p>
                <div className="flex items-center space-x-2">
                  {suggestion.actionUrl && (
                    <Link
                      to={suggestion.actionUrl}
                      onClick={() => actMutation.mutate(suggestion.id)}
                      className="btn btn-sm btn-primary"
                    >
                      {suggestion.type === 'review' ? '📖 Review Now' : '➡️ Continue'}
                    </Link>
                  )}
                  <button
                    onClick={() => dismissMutation.mutate(suggestion.id)}
                    disabled={dismissMutation.isPending}
                    className="btn btn-sm btn-secondary"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {suggestions.length > 5 && (
        <div className="text-center mt-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            +{suggestions.length - 5} more suggestions
          </p>
        </div>
      )}
    </div>
  );
}

