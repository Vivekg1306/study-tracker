import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import NotificationPermission from '../components/NotificationPermission';
import { useNotifications } from '../lib/notifications';

type AccentColor = 'violet' | 'blue' | 'emerald' | 'rose' | 'amber' | 'cyan';

interface AppSettings {
  notifications: {
    studyReminders: boolean;
    dailyChallenges: boolean;
    achievements: boolean;
    streakAlerts: boolean;
    soundEnabled: boolean;
  };
  pomodoro: {
    focusDuration: number;
    shortBreakDuration: number;
    longBreakDuration: number;
    autoStartBreaks: boolean;
    autoStartPomodoros: boolean;
  };
  accessibility: {
    reducedMotion: boolean;
    highContrast: boolean;
    fontSize: 'small' | 'medium' | 'large';
  };
}

const DEFAULT_SETTINGS: AppSettings = {
  notifications: {
    studyReminders: true,
    dailyChallenges: true,
    achievements: true,
    streakAlerts: true,
    soundEnabled: true,
  },
  pomodoro: {
    focusDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    autoStartBreaks: false,
    autoStartPomodoros: false,
  },
  accessibility: {
    reducedMotion: false,
    highContrast: false,
    fontSize: 'medium',
  },
};

const ACCENT_COLORS: { id: AccentColor; name: string; preview: string }[] = [
  { id: 'violet', name: 'Royal Violet', preview: '#8b5cf6' },
  { id: 'blue', name: 'Ocean Blue', preview: '#3b82f6' },
  { id: 'emerald', name: 'Forest Green', preview: '#10b981' },
  { id: 'rose', name: 'Rose Pink', preview: '#f43f5e' },
  { id: 'amber', name: 'Sunset Amber', preview: '#f59e0b' },
  { id: 'cyan', name: 'Aqua Cyan', preview: '#06b6d4' },
];

export default function Settings() {
  const navigate = useNavigate();
  const { theme, accentColor, setTheme, setAccentColor } = useTheme();
  const { sendStudyReminder, isGranted: notificationsGranted } = useNotifications();
  
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('app-settings');
    return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
  });
  const [activeTab, setActiveTab] = useState<'appearance' | 'notifications' | 'pomodoro' | 'accessibility' | 'data'>('appearance');
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleTestNotification = async () => {
    if (notificationsGranted) {
      await sendStudyReminder('This is a test notification! 🎉');
    } else {
      alert('Please enable notifications first');
    }
  };

  // Save settings to localStorage
  useEffect(() => {
    localStorage.setItem('app-settings', JSON.stringify(settings));
    
    // Apply reduced motion
    if (settings.accessibility.reducedMotion) {
      document.documentElement.classList.add('reduce-motion');
    } else {
      document.documentElement.classList.remove('reduce-motion');
    }

    // Apply font size
    document.documentElement.classList.remove('text-sm', 'text-base', 'text-lg');
    switch (settings.accessibility.fontSize) {
      case 'small':
        document.documentElement.classList.add('text-sm');
        break;
      case 'large':
        document.documentElement.classList.add('text-lg');
        break;
      default:
        document.documentElement.classList.add('text-base');
    }
  }, [settings]);

  const updateNestedSettings = <K extends keyof AppSettings, NK extends keyof AppSettings[K]>(
    category: K,
    key: NK,
    value: AppSettings[K][NK]
  ) => {
    setSettings((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: value,
      },
    }));
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    setTheme('system');
    setAccentColor('violet');
    localStorage.removeItem('app-settings');
    setShowResetConfirm(false);
  };

  const tabs = [
    { id: 'appearance', label: 'Appearance', icon: '🎨' },
    { id: 'notifications', label: 'Notifications', icon: '🔔' },
    { id: 'pomodoro', label: 'Pomodoro', icon: '🍅' },
    { id: 'accessibility', label: 'Accessibility', icon: '♿' },
    { id: 'data', label: 'Data & Privacy', icon: '🔒' },
  ];

  return (
    <div className="animate-fade-in max-w-4xl mx-auto">
      <div className="mb-8">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-white transition-colors mb-4"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
        <h1 className="text-2xl font-bold text-surface-900 dark:text-white flex items-center gap-3">
          <span className="text-3xl">⚙️</span> Settings
        </h1>
        <p className="text-surface-500 dark:text-surface-400 mt-1">
          Customize your study experience
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Tabs Navigation */}
        <div className="lg:w-56 flex-shrink-0">
          <nav className="card p-2 space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-all ${
                  activeTab === tab.id
                    ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300'
                    : 'text-surface-600 dark:text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-800'
                }`}
              >
                <span className="text-lg">{tab.icon}</span>
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Settings Content */}
        <div className="flex-1 card p-6">
          {/* Appearance Tab */}
          {activeTab === 'appearance' && (
            <div className="space-y-8">
              <div>
                <h2 className="text-lg font-semibold text-surface-900 dark:text-white mb-4">Theme</h2>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'light', label: 'Light', icon: '☀️' },
                    { id: 'dark', label: 'Dark', icon: '🌙' },
                    { id: 'system', label: 'System', icon: '💻' },
                  ].map((option) => (
                    <button
                      key={option.id}
                      onClick={() => setTheme(option.id as 'light' | 'dark' | 'system')}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        theme === option.id
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30'
                          : 'border-surface-200 dark:border-surface-700 hover:border-surface-300 dark:hover:border-surface-600'
                      }`}
                    >
                      <span className="text-2xl">{option.icon}</span>
                      <p className="mt-2 font-medium text-surface-900 dark:text-white">{option.label}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="text-lg font-semibold text-surface-900 dark:text-white mb-4">Accent Color</h2>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                  {ACCENT_COLORS.map((color) => (
                    <button
                      key={color.id}
                      onClick={() => setAccentColor(color.id)}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        accentColor === color.id
                          ? 'border-surface-900 dark:border-white'
                          : 'border-transparent hover:border-surface-300 dark:hover:border-surface-600'
                      }`}
                      title={color.name}
                    >
                      <div
                        className="w-8 h-8 rounded-full mx-auto shadow-lg"
                        style={{ backgroundColor: color.preview }}
                      />
                      <p className="text-xs mt-2 text-surface-600 dark:text-surface-400 text-center truncate">
                        {color.name}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-surface-900 dark:text-white">Notification Preferences</h2>
              
              {/* Browser Permission */}
              <NotificationPermission />
              
              {/* Notification Types */}
              <div className="mt-6">
                <h3 className="text-sm font-medium text-surface-700 dark:text-surface-300 mb-4">
                  Notification Types
                </h3>
                
                {[
                  { key: 'studyReminders', label: 'Study Reminders', description: 'Get reminded to study based on your timetable', icon: '📚' },
                  { key: 'dailyChallenges', label: 'Daily Challenges', description: 'Notifications about new daily challenges', icon: '🎯' },
                  { key: 'achievements', label: 'Achievements', description: 'Get notified when you earn achievements', icon: '🏆' },
                  { key: 'streakAlerts', label: 'Streak Alerts', description: 'Reminders to maintain your streak', icon: '🔥' },
                  { key: 'soundEnabled', label: 'Sound Effects', description: 'Play sounds for timer and notifications', icon: '🔊' },
                ].map((setting) => (
                  <div key={setting.key} className="flex items-center justify-between py-4 border-b border-surface-200 dark:border-surface-700 last:border-0">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{setting.icon}</span>
                      <div>
                        <p className="font-medium text-surface-900 dark:text-white">{setting.label}</p>
                        <p className="text-sm text-surface-500 dark:text-surface-400">{setting.description}</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications[setting.key as keyof typeof settings.notifications]}
                        onChange={(e) => updateNestedSettings('notifications', setting.key as any, e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-surface-300 dark:bg-surface-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-surface-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-surface-600 peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                ))}
              </div>

              {/* Test Notification */}
              <div className="mt-6 p-4 rounded-xl bg-surface-100 dark:bg-surface-800">
                <h3 className="font-medium text-surface-900 dark:text-white mb-2">Test Notifications</h3>
                <p className="text-sm text-surface-600 dark:text-surface-400 mb-3">
                  Send a test notification to make sure everything is working
                </p>
                <button
                  onClick={handleTestNotification}
                  className="btn btn-secondary btn-sm"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  Send Test Notification
                </button>
              </div>
            </div>
          )}

          {/* Pomodoro Tab */}
          {activeTab === 'pomodoro' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-surface-900 dark:text-white">Timer Settings</h2>
              
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                    Focus Duration (min)
                  </label>
                  <input
                    type="number"
                    value={settings.pomodoro.focusDuration}
                    onChange={(e) => updateNestedSettings('pomodoro', 'focusDuration', parseInt(e.target.value) || 25)}
                    min={1}
                    max={120}
                    className="input text-center"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                    Short Break (min)
                  </label>
                  <input
                    type="number"
                    value={settings.pomodoro.shortBreakDuration}
                    onChange={(e) => updateNestedSettings('pomodoro', 'shortBreakDuration', parseInt(e.target.value) || 5)}
                    min={1}
                    max={30}
                    className="input text-center"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                    Long Break (min)
                  </label>
                  <input
                    type="number"
                    value={settings.pomodoro.longBreakDuration}
                    onChange={(e) => updateNestedSettings('pomodoro', 'longBreakDuration', parseInt(e.target.value) || 15)}
                    min={1}
                    max={60}
                    className="input text-center"
                  />
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-surface-200 dark:border-surface-700">
                {[
                  { key: 'autoStartBreaks', label: 'Auto-start Breaks', description: 'Automatically start break timer after focus session' },
                  { key: 'autoStartPomodoros', label: 'Auto-start Pomodoros', description: 'Automatically start next focus session after break' },
                ].map((setting) => (
                  <div key={setting.key} className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-surface-900 dark:text-white">{setting.label}</p>
                      <p className="text-sm text-surface-500 dark:text-surface-400">{setting.description}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.pomodoro[setting.key as keyof typeof settings.pomodoro] as boolean}
                        onChange={(e) => updateNestedSettings('pomodoro', setting.key as any, e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-surface-300 dark:bg-surface-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-surface-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-surface-600 peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Accessibility Tab */}
          {activeTab === 'accessibility' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-surface-900 dark:text-white">Accessibility Options</h2>
              
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Font Size
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'small', label: 'Small', preview: 'Aa' },
                    { id: 'medium', label: 'Medium', preview: 'Aa' },
                    { id: 'large', label: 'Large', preview: 'Aa' },
                  ].map((size) => (
                    <button
                      key={size.id}
                      onClick={() => updateNestedSettings('accessibility', 'fontSize', size.id as any)}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        settings.accessibility.fontSize === size.id
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30'
                          : 'border-surface-200 dark:border-surface-700 hover:border-surface-300 dark:hover:border-surface-600'
                      }`}
                    >
                      <span className={`font-bold text-surface-900 dark:text-white ${
                        size.id === 'small' ? 'text-sm' : size.id === 'large' ? 'text-xl' : 'text-base'
                      }`}>
                        {size.preview}
                      </span>
                      <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">{size.label}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-surface-200 dark:border-surface-700">
                {[
                  { key: 'reducedMotion', label: 'Reduced Motion', description: 'Minimize animations and transitions' },
                  { key: 'highContrast', label: 'High Contrast', description: 'Increase contrast for better visibility' },
                ].map((setting) => (
                  <div key={setting.key} className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-surface-900 dark:text-white">{setting.label}</p>
                      <p className="text-sm text-surface-500 dark:text-surface-400">{setting.description}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.accessibility[setting.key as keyof typeof settings.accessibility] as boolean}
                        onChange={(e) => updateNestedSettings('accessibility', setting.key as any, e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-surface-300 dark:bg-surface-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-surface-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-surface-600 peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Data & Privacy Tab */}
          {activeTab === 'data' && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-surface-900 dark:text-white">Data Management</h2>
              
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-700">
                  <h3 className="font-medium text-surface-900 dark:text-white mb-2">Export Your Data</h3>
                  <p className="text-sm text-surface-500 dark:text-surface-400 mb-3">
                    Download all your study data including skills, sessions, and progress.
                  </p>
                  <button className="btn btn-outline">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Export Data
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50">
                  <h3 className="font-medium text-red-900 dark:text-red-200 mb-2">Danger Zone</h3>
                  <p className="text-sm text-red-700 dark:text-red-300 mb-3">
                    Reset all settings to their default values.
                  </p>
                  <button
                    onClick={() => setShowResetConfirm(true)}
                    className="btn bg-red-500 hover:bg-red-600 text-white"
                  >
                    Reset Settings
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="modal-overlay" onClick={() => setShowResetConfirm(false)}>
          <div className="modal-content max-w-sm" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-surface-900 dark:text-white mb-2">Reset Settings?</h3>
            <p className="text-surface-600 dark:text-surface-400 mb-6">
              This will reset all settings to their default values. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="btn btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={resetSettings}
                className="btn bg-red-500 hover:bg-red-600 text-white flex-1"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
