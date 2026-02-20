import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import CreateSkillModal from '../components/CreateSkillModal';
import ImportRoadmapModal from '../components/ImportRoadmapModal';
import SkillCard from '../components/SkillCard';
import StudySuggestions from '../components/StudySuggestions';
import SkillRecommendations from '../components/SkillRecommendations';
import HeatmapCalendar from '../components/HeatmapCalendar';
import DailyChallenges from '../components/DailyChallenges';
import QuickActions from '../components/QuickActions';
import StudyStats from '../components/StudyStats';
import GoalTracker from '../components/GoalTracker';
import MotivationalQuote from '../components/MotivationalQuote';
import PomodoroTimer from '../components/PomodoroTimer';
import LogSessionModal from '../components/LogSessionModal';
import RecentActivity from '../components/RecentActivity';
import WeeklyProgress from '../components/WeeklyProgress';

export default function Dashboard() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showLogSession, setShowLogSession] = useState(false);
  const [showPomodoro, setShowPomodoro] = useState(false);
  const queryClient = useQueryClient();

  const { data: skills, isLoading } = useQuery({
    queryKey: ['skills'],
    queryFn: api.getSkills,
  });

  const createSkillMutation = useMutation({
    mutationFn: api.createSkill,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      setShowCreateModal(false);
    },
  });

  // Get greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return { text: 'Good morning', emoji: '🌅' };
    if (hour < 18) return { text: 'Good afternoon', emoji: '☀️' };
    return { text: 'Good evening', emoji: '🌙' };
  };

  const greeting = getGreeting();

  if (isLoading) {
    return (
      <div className="space-y-8">
        {/* Header skeleton */}
        <div className="flex justify-between items-start">
          <div>
            <div className="skeleton h-8 w-48 mb-2" />
            <div className="skeleton h-4 w-64" />
          </div>
          <div className="flex gap-3">
            <div className="skeleton h-10 w-36" />
            <div className="skeleton h-10 w-28" />
          </div>
        </div>
        {/* Cards skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <div className="skeleton h-6 w-32 mb-2" />
                  <div className="skeleton h-4 w-full" />
                </div>
                <div className="skeleton w-20 h-20 rounded-full" />
              </div>
              <div className="pt-4 border-t border-surface-200 dark:border-surface-700">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="skeleton h-3 w-16 mb-1" />
                    <div className="skeleton h-5 w-20" />
                  </div>
                  <div>
                    <div className="skeleton h-3 w-12 mb-1" />
                    <div className="skeleton h-5 w-16" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white flex items-center gap-3">
            <span className="text-3xl">{greeting.emoji}</span> 
            {greeting.text}!
          </h1>
          <p className="text-surface-500 dark:text-surface-400 mt-1">
            Let's make today a productive learning day
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setShowPomodoro(true)}
            className="btn bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg hover:shadow-xl transition-all"
          >
            <span className="text-lg">🍅</span> Start Pomodoro
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary group"
          >
            <svg className="w-5 h-5 group-hover:rotate-90 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Skill
          </button>
        </div>
      </div>

      {/* Motivational Quote */}
      <MotivationalQuote />

      {/* Stats and Actions Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <QuickActions 
          onStartStudy={() => setShowPomodoro(true)} 
          onLogSession={() => setShowLogSession(true)}
        />
        
        {/* Study Stats */}
        <StudyStats />
        
        {/* Daily Challenges */}
        <DailyChallenges />
      </div>

      {/* Goals Section */}
      <GoalTracker />

      {/* Weekly Progress and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <WeeklyProgress />
        <RecentActivity limit={5} />
      </div>

      {/* Study Heatmap */}
      <HeatmapCalendar days={120} />

      {/* AI Suggestions */}
      {skills && skills.length > 0 && <StudySuggestions />}

      {/* Skill Recommendations */}
      {skills && skills.length > 0 && <SkillRecommendations />}

      {/* My Skills Section */}
      <div>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
              <span className="text-2xl">📚</span> My Skills
            </h2>
            <p className="text-surface-500 dark:text-surface-400 text-sm mt-0.5">
              {skills?.length || 0} skills tracked
            </p>
          </div>
          <button
            onClick={() => setShowImportModal(true)}
            className="btn btn-secondary btn-sm group"
          >
            <svg className="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Import Roadmap
          </button>
        </div>

        {skills && skills.length === 0 ? (
          /* Empty state */
          <div className="card p-12 text-center">
            <div className="relative w-24 h-24 mx-auto mb-6">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-500/20 to-accent-cyan/20 rounded-full blur-xl" />
              <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-surface-100 to-surface-200 dark:from-surface-800 dark:to-surface-700 flex items-center justify-center">
                <svg className="w-12 h-12 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
            </div>
            <h3 className="text-xl font-semibold text-surface-900 dark:text-white mb-2">
              Start your learning journey
            </h3>
            <p className="text-surface-500 dark:text-surface-400 max-w-sm mx-auto mb-8">
              Create your first skill to begin tracking your progress and unlock achievements as you learn.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn btn-primary btn-lg"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Create Your First Skill
              </button>
              <button
                onClick={() => setShowImportModal(true)}
                className="btn btn-secondary"
              >
                Import a Roadmap
              </button>
            </div>
          </div>
        ) : (
          /* Skills grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {skills?.map((skill: any, index: number) => (
              <Link 
                key={skill.id} 
                to={`/skills/${skill.id}`}
                className="animate-fade-in-up"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <SkillCard skill={skill} />
              </Link>
            ))}
            
            {/* Add new skill card */}
            <button
              onClick={() => setShowCreateModal(true)}
              className="card card-hover p-6 border-2 border-dashed border-surface-300 dark:border-surface-700 hover:border-primary-400 dark:hover:border-primary-600 group min-h-[200px] flex flex-col items-center justify-center gap-4 transition-all"
            >
              <div className="w-16 h-16 rounded-2xl bg-surface-100 dark:bg-surface-800 group-hover:bg-primary-50 dark:group-hover:bg-primary-950/50 flex items-center justify-center transition-colors">
                <svg className="w-8 h-8 text-surface-400 group-hover:text-primary-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <div className="text-center">
                <p className="font-medium text-surface-600 dark:text-surface-400 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                  Add New Skill
                </p>
                <p className="text-sm text-surface-400 dark:text-surface-500">
                  Track something new
                </p>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Modals */}
      {showCreateModal && (
        <CreateSkillModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={(data) => createSkillMutation.mutate(data)}
          isLoading={createSkillMutation.isPending}
        />
      )}

      {showImportModal && (
        <ImportRoadmapModal
          onClose={() => setShowImportModal(false)}
        />
      )}

      {showPomodoro && (
        <PomodoroTimer
          skillId={skills?.[0]?.id}
          onClose={() => setShowPomodoro(false)}
          onComplete={(minutes) => {
            console.log(`Completed ${minutes} minutes of study`);
          }}
        />
      )}

      {showLogSession && (
        <LogSessionModal onClose={() => setShowLogSession(false)} />
      )}
    </div>
  );
}
