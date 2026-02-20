import { format, parseISO } from 'date-fns';

interface Session {
  id: string;
  date: string;
  duration_minutes: number;
  note?: string;
  topic_id?: string;
}

interface SessionListProps {
  sessions: Session[];
}

export default function SessionList({ sessions }: SessionListProps) {
  if (sessions.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No sessions logged yet
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {sessions.map((session) => (
        <div
          key={session.id}
          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
        >
          <div className="flex-1">
            <div className="flex items-center space-x-3">
              <span className="font-medium text-gray-900">
                {format(parseISO(session.date), 'MMM d, yyyy')}
              </span>
              <span className="text-primary-600 font-semibold">
                {session.duration_minutes} min
              </span>
            </div>
            {session.note && (
              <p className="text-sm text-gray-600 mt-1">{session.note}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}


