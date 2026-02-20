import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';

interface SharedAchievement {
  id: string;
  user_id: string;
  share_type: string;
  title: string;
  description?: string;
  metadata?: {
    xp?: number;
    level?: number;
    streak?: number;
    hours?: number;
  };
  likes_count: number;
  comments_count: number;
  created_at: string;
  user?: { id: string; raw_user_meta_data?: { name?: string; avatar_url?: string } };
}

interface Comment {
  id: string;
  content: string;
  created_at: string;
  user?: { id: string; raw_user_meta_data?: { name?: string } };
}

export default function AchievementFeed() {
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedAchievement, setSelectedAchievement] = useState<SharedAchievement | null>(null);
  const [showComments, setShowComments] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: feed = [], isLoading } = useQuery({
    queryKey: ['achievement-feed'],
    queryFn: () => api.getAchievementFeed({ limit: 20 }),
  });

  const { data: comments = [] } = useQuery({
    queryKey: ['achievement-comments', showComments],
    queryFn: () => showComments ? api.getAchievementComments(showComments) : [],
    enabled: !!showComments,
  });

  const likeMutation = useMutation({
    mutationFn: api.likeAchievement,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['achievement-feed'] });
    },
  });

  const commentMutation = useMutation({
    mutationFn: ({ id, content }: { id: string; content: string }) =>
      api.commentOnAchievement(id, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['achievement-comments', showComments] });
      queryClient.invalidateQueries({ queryKey: ['achievement-feed'] });
    },
  });

  const shareMutation = useMutation({
    mutationFn: api.shareAchievement,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['achievement-feed'] });
      setShowShareModal(false);
    },
  });

  const [newComment, setNewComment] = useState('');
  const [shareData, setShareData] = useState({
    shareType: 'milestone',
    title: '',
    description: '',
    visibility: 'public',
  });

  const handleShare = (e: React.FormEvent) => {
    e.preventDefault();
    shareMutation.mutate(shareData);
  };

  const handleComment = (achievementId: string) => {
    if (newComment.trim()) {
      commentMutation.mutate({ id: achievementId, content: newComment });
      setNewComment('');
    }
  };

  const getShareTypeIcon = (type: string) => {
    switch (type) {
      case 'achievement': return '🏆';
      case 'milestone': return '🎯';
      case 'streak': return '🔥';
      case 'level_up': return '⬆️';
      default: return '✨';
    }
  };

  const getShareTypeColor = (type: string) => {
    switch (type) {
      case 'achievement': return 'from-amber-400 to-amber-600';
      case 'milestone': return 'from-emerald-400 to-emerald-600';
      case 'streak': return 'from-orange-400 to-orange-600';
      case 'level_up': return 'from-purple-400 to-purple-600';
      default: return 'from-primary-400 to-primary-600';
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      {/* Share Button */}
      <div className="card">
        <button
          onClick={() => setShowShareModal(true)}
          className="w-full flex items-center gap-3 p-4 rounded-xl bg-surface-100 dark:bg-surface-700 hover:bg-surface-200 dark:hover:bg-surface-600 transition-colors text-left"
        >
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <span className="text-surface-500 dark:text-surface-400">Share your achievement or milestone...</span>
        </button>
      </div>

      {/* Feed */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card animate-pulse">
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-surface-200 dark:bg-surface-700" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-surface-200 dark:bg-surface-700 rounded w-1/3" />
                  <div className="h-20 bg-surface-200 dark:bg-surface-700 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : feed.length > 0 ? (
        <div className="space-y-4">
          {feed.map((achievement: SharedAchievement) => (
            <div key={achievement.id} className="card">
              {/* Header */}
              <div className="flex items-start gap-3 mb-4">
                <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${getShareTypeColor(achievement.share_type)} flex items-center justify-center text-white text-xl`}>
                  {achievement.user?.raw_user_meta_data?.name?.charAt(0) || '?'}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-surface-900 dark:text-white">
                      {achievement.user?.raw_user_meta_data?.name || 'Anonymous'}
                    </span>
                    <span className="text-surface-400">·</span>
                    <span className="text-sm text-surface-500">{formatTime(achievement.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-surface-500">
                    <span>{getShareTypeIcon(achievement.share_type)}</span>
                    <span className="capitalize">{achievement.share_type.replace('_', ' ')}</span>
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className={`p-4 rounded-xl bg-gradient-to-r ${getShareTypeColor(achievement.share_type)}/10 border border-${achievement.share_type === 'achievement' ? 'amber' : achievement.share_type === 'milestone' ? 'emerald' : 'primary'}-200 dark:border-surface-700 mb-4`}>
                <h3 className="font-bold text-lg text-surface-900 dark:text-white mb-1">
                  {achievement.title}
                </h3>
                {achievement.description && (
                  <p className="text-surface-600 dark:text-surface-400">
                    {achievement.description}
                  </p>
                )}
                {achievement.metadata && (
                  <div className="flex gap-4 mt-3">
                    {achievement.metadata.xp && (
                      <span className="text-sm font-medium text-amber-600 dark:text-amber-400">
                        +{achievement.metadata.xp} XP
                      </span>
                    )}
                    {achievement.metadata.streak && (
                      <span className="text-sm font-medium text-orange-600 dark:text-orange-400">
                        🔥 {achievement.metadata.streak} day streak
                      </span>
                    )}
                    {achievement.metadata.hours && (
                      <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                        ⏱️ {achievement.metadata.hours}h studied
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-4 pt-3 border-t border-surface-200 dark:border-surface-700">
                <button
                  onClick={() => likeMutation.mutate(achievement.id)}
                  className="flex items-center gap-2 text-surface-500 hover:text-rose-500 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  <span>{achievement.likes_count}</span>
                </button>
                <button
                  onClick={() => setShowComments(showComments === achievement.id ? null : achievement.id)}
                  className="flex items-center gap-2 text-surface-500 hover:text-primary-500 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  <span>{achievement.comments_count}</span>
                </button>
                <button className="flex items-center gap-2 text-surface-500 hover:text-emerald-500 transition-colors ml-auto">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                  <span>Share</span>
                </button>
              </div>

              {/* Comments */}
              {showComments === achievement.id && (
                <div className="mt-4 pt-4 border-t border-surface-200 dark:border-surface-700">
                  <div className="space-y-3 max-h-60 overflow-y-auto mb-4">
                    {comments.length > 0 ? (
                      comments.map((comment: Comment) => (
                        <div key={comment.id} className="flex gap-2">
                          <div className="w-8 h-8 rounded-full bg-surface-200 dark:bg-surface-700 flex items-center justify-center text-sm font-medium">
                            {comment.user?.raw_user_meta_data?.name?.charAt(0) || '?'}
                          </div>
                          <div className="flex-1 bg-surface-100 dark:bg-surface-700 rounded-xl px-3 py-2">
                            <span className="font-medium text-sm text-surface-900 dark:text-white">
                              {comment.user?.raw_user_meta_data?.name || 'User'}
                            </span>
                            <p className="text-sm text-surface-600 dark:text-surface-400">
                              {comment.content}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-surface-500 py-4">No comments yet. Be the first!</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Write a comment..."
                      className="input flex-1"
                      onKeyPress={(e) => e.key === 'Enter' && handleComment(achievement.id)}
                    />
                    <button
                      onClick={() => handleComment(achievement.id)}
                      disabled={!newComment.trim() || commentMutation.isPending}
                      className="btn btn-primary"
                    >
                      Post
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <div className="text-6xl mb-4">📢</div>
          <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-2">
            No Activity Yet
          </h3>
          <p className="text-surface-600 dark:text-surface-400 mb-4">
            Be the first to share an achievement or milestone!
          </p>
          <button
            onClick={() => setShowShareModal(true)}
            className="btn btn-primary"
          >
            Share Something
          </button>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-surface-800 rounded-2xl p-6 w-full max-w-md animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-surface-900 dark:text-white">Share Achievement</h2>
              <button
                onClick={() => setShowShareModal(false)}
                className="text-surface-500 hover:text-surface-700"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleShare} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Type
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {['achievement', 'milestone', 'streak', 'level_up'].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setShareData({ ...shareData, shareType: type })}
                      className={`p-3 rounded-xl border-2 transition-all ${
                        shareData.shareType === type
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                          : 'border-surface-200 dark:border-surface-700'
                      }`}
                    >
                      <div className="text-xl mb-1">{getShareTypeIcon(type)}</div>
                      <div className="text-xs text-surface-600 dark:text-surface-400 capitalize">
                        {type.replace('_', ' ')}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={shareData.title}
                  onChange={(e) => setShareData({ ...shareData, title: e.target.value })}
                  placeholder="e.g., Completed 100 hours of study!"
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                  Description (optional)
                </label>
                <textarea
                  value={shareData.description}
                  onChange={(e) => setShareData({ ...shareData, description: e.target.value })}
                  placeholder="Share more details..."
                  className="input min-h-[100px]"
                  rows={3}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowShareModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={shareMutation.isPending || !shareData.title}
                  className="btn btn-primary flex-1"
                >
                  {shareMutation.isPending ? 'Sharing...' : 'Share'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}







