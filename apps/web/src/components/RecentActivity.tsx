import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { Link } from 'react-router-dom';

interface RecentActivityProps {
  limit?: number;
}

export default function RecentActivity({ limit = 5 }: RecentActivityProps) {
  const { data: sessions } = useQuery({
    queryKey: ['recent-sessions'],
    queryFn: () => api.getSessions({
      limit: limit * 2, // Fetch extra to account for filtering
    }),
  });

  const { data: skills } = useQuery({
    queryKey: ['skills'],
    queryFn: api.getSkills,
  });

  // Build activity items from sessions
  const activities = (sessions || []).slice(0, limit).map((session: any) => {
    const skill = skills?.find((s: any) => s.id === session.skill_id);
    return {
      id: session.id,
      type: 'session',
      skillId: session.skill_id,
      skillTitle: skill?.title || 'Unknown Skill',
      duration: session.duration_minutes,
      date: session.date,
      createdAt: session.created_at,
      note: session.note,
    };
  });

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'session':
        return '📚';
      case 'achievement':
        return '🏆';
      case 'flashcard':
        return '🗂️';
      default:
        return '⚡';
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'session':
        return 'from-primary-500 to-primary-600';
      case 'achievement':
        return 'from-amber-500 to-orange-500';
      case 'flashcard':
        return 'from-accent-cyan to-blue-500';
      default:
        return 'from-accent-emerald to-green-600';
    }
  };

  if (!activities || activities.length === 0) {
    return (
      <div className="card p-5">
        <h2 className="font-bold text-surface-900 dark:text-white flex items-center gap-2 mb-4">
          <span className="text-xl">📋</span> Recent Activity
        </h2>
        <div className="text-center py-8 text-surface-500 dark:text-surface-400">
          <div className="text-3xl mb-2">📝</div>
          <p>No recent activity yet.</p>
          <p className="text-sm mt-1">Start studying to see your progress here!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-surface-900 dark:text-white flex items-center gap-2">
          <span className="text-xl">📋</span> Recent Activity
        </h2>
        <Link 
          to="/analytics"
          className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
        >
          View all →
        </Link>
      </div>

      <div className="space-y-3">
        {activities.map((activity: any) => (
          <div
            key={activity.id}
            className="flex items-start gap-3 p-3 rounded-xl hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors group"
          >
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${getActivityColor(activity.type)} flex items-center justify-center text-white shadow-md flex-shrink-0`}>
              <span className="text-lg">{getActivityIcon(activity.type)}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <Link
                  to={`/skills/${activity.skillId}`}
                  className="font-medium text-surface-900 dark:text-white truncate hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                >
                  {activity.skillTitle}
                </Link>
                <span className="text-xs text-surface-400 dark:text-surface-500 whitespace-nowrap">
                  {formatDistanceToNow(parseISO(activity.createdAt), { addSuffix: true })}
                </span>
              </div>
              <p className="text-sm text-surface-500 dark:text-surface-400 mt-0.5">
                Studied for <span className="font-medium text-surface-700 dark:text-surface-300">{activity.duration} minutes</span>
              </p>
              {activity.note && (
                <p className="text-xs text-surface-400 dark:text-surface-500 mt-1 truncate">
                  {activity.note}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

