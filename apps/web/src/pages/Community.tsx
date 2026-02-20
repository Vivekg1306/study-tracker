import React, { useState } from 'react';
import StudyGroups from '../components/social/StudyGroups';
import Partners from '../components/social/Partners';
import AchievementFeed from '../components/social/AchievementFeed';
import CommunityDecks from '../components/social/CommunityDecks';
import StudyRooms from '../components/social/StudyRooms';

type TabType = 'feed' | 'groups' | 'partners' | 'decks' | 'rooms';

export default function Community() {
  const [activeTab, setActiveTab] = useState<TabType>('feed');

  const tabs = [
    { id: 'feed' as TabType, label: 'Activity Feed', icon: '📢', description: 'See what others are achieving' },
    { id: 'groups' as TabType, label: 'Study Groups', icon: '👥', description: 'Join or create study groups' },
    { id: 'partners' as TabType, label: 'Partners', icon: '🤝', description: 'Accountability partners' },
    { id: 'decks' as TabType, label: 'Flashcard Library', icon: '📚', description: 'Community flashcards' },
    { id: 'rooms' as TabType, label: 'Study Rooms', icon: '🎧', description: 'Virtual co-working' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-surface-900 dark:text-white mb-2">
          Community
        </h1>
        <p className="text-surface-600 dark:text-surface-400">
          Connect with fellow learners, share achievements, and study together
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="overflow-x-auto scrollbar-hide -mx-4 sm:-mx-6 px-4 sm:px-6">
        <div className="flex gap-2 min-w-max pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`
                flex items-center gap-2 px-4 py-3 rounded-xl font-medium transition-all
                ${activeTab === tab.id
                  ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/25'
                  : 'bg-white dark:bg-surface-800 text-surface-600 dark:text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-700'
                }
              `}
            >
              <span className="text-xl">{tab.icon}</span>
              <div className="text-left">
                <div className="font-semibold">{tab.label}</div>
                <div className={`text-xs ${activeTab === tab.id ? 'text-white/70' : 'text-surface-500'}`}>
                  {tab.description}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'feed' && <AchievementFeed />}
        {activeTab === 'groups' && <StudyGroups />}
        {activeTab === 'partners' && <Partners />}
        {activeTab === 'decks' && <CommunityDecks />}
        {activeTab === 'rooms' && <StudyRooms />}
      </div>
    </div>
  );
}

