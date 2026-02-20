import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import CreateTopicModal from '../components/CreateTopicModal';
import LogTimeModal from '../components/LogTimeModal';
import MarkCompleteModal from '../components/MarkCompleteModal';
import QuickAddButtons from '../components/QuickAddButtons';
import SessionList from '../components/SessionList';
import StudyTimerWidget from '../components/StudyTimerWidget';
import NotesList from '../components/NotesList';
import NoteComposer from '../components/NoteComposer';
import NoteViewer from '../components/NoteViewer';
import TopicResources from '../components/TopicResources';
import PomodoroTimer from '../components/PomodoroTimer';
import ResourceLibrary from '../components/ResourceLibrary';

export default function SkillDetail() {
  const { skillId } = useParams<{ skillId: string }>();
  const navigate = useNavigate();
  const [showCreateTopic, setShowCreateTopic] = useState(false);
  const [showLogTime, setShowLogTime] = useState(false);
  const [showMarkComplete, setShowMarkComplete] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<any>(null);
  const [showNoteComposer, setShowNoteComposer] = useState(false);
  const [viewingNote, setViewingNote] = useState<any>(null);
  const [editingNote, setEditingNote] = useState<any>(null);
  const [selectedTopicForResources, setSelectedTopicForResources] = useState<any>(null);
  const [showPomodoro, setShowPomodoro] = useState(false);
  const queryClient = useQueryClient();

  const { data: skill } = useQuery({
    queryKey: ['skill', skillId],
    queryFn: () => api.getSkill(skillId!),
    enabled: !!skillId,
  });

  const { data: topics } = useQuery({
    queryKey: ['topics', skillId],
    queryFn: () => api.getSkillTopics(skillId!),
    enabled: !!skillId,
  });

  const { data: progress } = useQuery({
    queryKey: ['progress', skillId],
    queryFn: () => api.getSkillProgress(skillId!),
    enabled: !!skillId,
  });

  const { data: sessions } = useQuery({
    queryKey: ['sessions', skillId],
    queryFn: () => api.getSkillSessions(skillId!),
    enabled: !!skillId,
  });

  const [roadmapCreated, setRoadmapCreated] = useState(false);

  const createRoadmapMutation = useMutation({
    mutationFn: (data: { title?: string }) =>
      api.createRoadmap(skillId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topics', skillId] });
      setRoadmapCreated(true);
    },
  });

  const quickAddMutation = useMutation({
    mutationFn: (minutes: number) =>
      api.createSession({
        skillId: skillId!,
        date: new Date().toISOString().split('T')[0],
        duration_minutes: minutes,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions', skillId] });
      queryClient.invalidateQueries({ queryKey: ['progress', skillId] });
    },
  });

  const handleQuickAdd = (minutes: number) => {
    quickAddMutation.mutate(minutes);
  };

  const handleMarkComplete = (topic: any) => {
    setSelectedTopic(topic);
    setShowMarkComplete(true);
  };

  // Ensure there's at least one roadmap
  // A roadmap exists if: we have topics, or we just created one, or topics is defined (even if empty)
  const hasRoadmap = roadmapCreated || (topics !== undefined && topics !== null);

  return (
    <div className="space-y-6">
      {/* Header Card with Progress */}
      <div className="card">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {skill?.title}
            </h1>
            {skill?.description && (
              <p className="text-gray-600 dark:text-gray-400">{skill.description}</p>
            )}
          </div>
          <div className="ml-6">
            <div className="flex gap-2">
              <button
                onClick={() => setShowPomodoro(true)}
                className="btn bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg hover:shadow-xl transition-all"
              >
                <span className="text-lg">🍅</span> Pomodoro
              </button>
              <QuickAddButtons
                onAdd={handleQuickAdd}
                isLoading={quickAddMutation.isPending}
              />
            </div>
          </div>
        </div>

        {/* Progress Stats */}
        {progress && (
          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div>
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Progress</div>
                <div className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                  {progress.percentComplete}%
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Time Spent</div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white">
                  {Math.round(progress.minutesSpent / 60)}h
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Remaining</div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white">
                  {Math.round(progress.remainingMinutes / 60)}h
                </div>
              </div>
              {progress.etaDays !== null && (
                <div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">ETA</div>
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">
                    {progress.etaDays} days
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Topics Section */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Topics & Roadmap</h2>
          <div className="flex space-x-2">
            {!hasRoadmap && (
              <button
                onClick={() =>
                  createRoadmapMutation.mutate({ title: 'Main Roadmap' })
                }
                className="btn btn-secondary btn-sm"
                disabled={createRoadmapMutation.isPending}
              >
                {createRoadmapMutation.isPending ? 'Creating...' : 'Create Roadmap'}
              </button>
            )}
            <button
              onClick={() => setShowCreateTopic(true)}
              className="btn btn-primary btn-sm"
              disabled={!hasRoadmap}
            >
              + Add Topic
            </button>
          </div>
        </div>

        {topics && topics.length > 0 ? (
          <div className="space-y-2">
            {topics.map((topic: any) => (
              <div key={topic.id}>
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <span className="font-medium text-gray-900 dark:text-white">
                        {topic.title}
                      </span>
                      {topic.completed_at && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200">
                          ✓ Completed
                        </span>
                      )}
                      {topic.est_minutes > 0 && (
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          ~{topic.est_minutes} min
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setSelectedTopicForResources(
                        selectedTopicForResources?.id === topic.id ? null : topic
                      )}
                      className="btn btn-secondary btn-sm"
                    >
                      📚 Resources
                    </button>
                    {!topic.completed_at && (
                      <button
                        onClick={() => handleMarkComplete(topic)}
                        className="btn btn-secondary btn-sm"
                      >
                        Mark Complete
                      </button>
                    )}
                  </div>
                </div>
                {selectedTopicForResources?.id === topic.id && (
                  <div className="mt-2 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <TopicResources topicId={topic.id} topicTitle={topic.title} />
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No topics yet. {!hasRoadmap ? 'Create a roadmap first.' : 'Add your first topic.'}
          </div>
        )}
      </div>

      {/* Notes Section */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">📝 Notes</h2>
          <button
            onClick={() => setShowNoteComposer(true)}
            className="btn btn-primary btn-sm"
          >
            + Add Note
          </button>
        </div>
        <NotesList
          skillId={skillId}
          showSearch={false}
          showFilters={true}
          onNoteClick={(note) => setViewingNote(note)}
        />
      </div>

      {/* Sessions */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Study Sessions</h2>
          <div className="flex space-x-2">
            {sessions && sessions.length > 0 && (
              <button
                onClick={() => api.exportSkillSessions(skillId!)}
                className="btn btn-secondary btn-sm"
              >
                📊 Export CSV
              </button>
            )}
            <button
              onClick={() => navigate(`/skills/${skillId}/quiz?title=${encodeURIComponent(skill?.title || '')}`)}
              className="btn btn-secondary btn-sm"
            >
              🧠 Generate Quiz
            </button>
            <button
              onClick={() => setShowLogTime(true)}
              className="btn btn-primary btn-sm"
            >
              + Log Time
            </button>
          </div>
        </div>
        <SessionList sessions={sessions || []} />
      </div>

      {/* Modals */}
      {showCreateTopic && (
        <CreateTopicModal
          skillId={skillId!}
          onClose={() => setShowCreateTopic(false)}
        />
      )}

      {showLogTime && (
        <LogTimeModal
          skillId={skillId!}
          topics={topics || []}
          onClose={() => setShowLogTime(false)}
        />
      )}

      {showMarkComplete && selectedTopic && (
        <MarkCompleteModal
          topic={selectedTopic}
          onClose={() => {
            setShowMarkComplete(false);
            setSelectedTopic(null);
          }}
        />
      )}

      {showNoteComposer && (
        <NoteComposer
          skillId={skillId}
          existingNote={editingNote}
          onClose={() => {
            setShowNoteComposer(false);
            setEditingNote(null);
          }}
        />
      )}

      {viewingNote && (
        <NoteViewer
          noteId={viewingNote.id}
          onEdit={() => {
            setEditingNote(viewingNote);
            setViewingNote(null);
            setShowNoteComposer(true);
          }}
          onClose={() => setViewingNote(null)}
        />
      )}

      {/* Resource Library */}
      <ResourceLibrary skillId={skillId} />

      {/* Study Timer Widget */}
      <StudyTimerWidget skillId={skillId!} skillTitle={skill?.title || ''} />

      {/* Pomodoro Timer Modal */}
      {showPomodoro && (
        <PomodoroTimer
          skillId={skillId}
          onClose={() => setShowPomodoro(false)}
          onComplete={(minutes) => {
            console.log(`Completed ${minutes} minutes of study`);
            queryClient.invalidateQueries({ queryKey: ['sessions', skillId] });
            queryClient.invalidateQueries({ queryKey: ['progress', skillId] });
          }}
        />
      )}
    </div>
  );
}

