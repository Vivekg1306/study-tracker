import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export default function SkillRecommendations() {
  const queryClient = useQueryClient();

  const { data: recommendations, isLoading } = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => api.getRecommendations(),
  });

  const generateMutation = useMutation({
    mutationFn: () => api.generateRecommendations(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recommendations'] });
    },
  });

  const acceptMutation = useMutation({
    mutationFn: (id: string) => api.acceptRecommendation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recommendations'] });
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      alert('Skill added to your dashboard!');
    },
  });

  const dismissMutation = useMutation({
    mutationFn: (id: string) => api.dismissRecommendation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recommendations'] });
    },
  });

  if (isLoading) {
    return (
      <div className="card">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-4"></div>
          <div className="h-20 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">💡 Recommended Skills</h2>
        <button
          onClick={() => generateMutation.mutate()}
          disabled={generateMutation.isPending}
          className="btn btn-secondary btn-sm"
        >
          {generateMutation.isPending ? '...' : '🔄 Refresh'}
        </button>
      </div>

      {!recommendations || recommendations.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Complete some skills to get personalized recommendations!
          </p>
          <button
            onClick={() => generateMutation.mutate()}
            disabled={generateMutation.isPending}
            className="btn btn-primary"
          >
            {generateMutation.isPending ? 'Generating...' : 'Generate Recommendations'}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {recommendations.slice(0, 3).map((rec: any) => (
            <div
              key={rec.id}
              className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-primary-500 dark:hover:border-primary-500 transition-colors"
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-semibold text-gray-900 dark:text-white">{rec.skill_name}</h3>
                <span className="text-xs bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200 px-2 py-1 rounded">
                  {Math.round(rec.confidence_score * 100)}% match
                </span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{rec.reason}</p>
              <div className="text-xs text-gray-500 dark:text-gray-500 mb-3">
                Based on: {rec.based_on_skills?.join(', ')}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => acceptMutation.mutate(rec.id)}
                  disabled={acceptMutation.isPending}
                  className="flex-1 py-2 px-4 bg-primary-600 hover:bg-primary-700 text-white rounded text-sm font-medium"
                >
                  ✅ Add Skill
                </button>
                <button
                  onClick={() => dismissMutation.mutate(rec.id)}
                  disabled={dismissMutation.isPending}
                  className="py-2 px-4 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded text-sm"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

