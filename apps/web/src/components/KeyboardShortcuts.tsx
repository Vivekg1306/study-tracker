import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

interface Shortcut {
  keys: string[];
  description: string;
  action: () => void;
  category: 'navigation' | 'actions' | 'general';
}

interface KeyboardShortcutsProps {
  onStartPomodoro?: () => void;
  onLogSession?: () => void;
  onToggleSidebar?: () => void;
}

export default function KeyboardShortcuts({
  onStartPomodoro,
  onLogSession,
  onToggleSidebar,
}: KeyboardShortcutsProps) {
  const [showHelp, setShowHelp] = useState(false);
  const navigate = useNavigate();

  const shortcuts: Shortcut[] = [
    // Navigation
    { keys: ['g', 'h'], description: 'Go to Dashboard', action: () => navigate('/'), category: 'navigation' },
    { keys: ['g', 's'], description: 'Go to Skills', action: () => navigate('/'), category: 'navigation' },
    { keys: ['g', 't'], description: 'Go to Timetable', action: () => navigate('/timetable'), category: 'navigation' },
    { keys: ['g', 'a'], description: 'Go to Analytics', action: () => navigate('/analytics'), category: 'navigation' },
    { keys: ['g', 'f'], description: 'Go to Flashcards', action: () => navigate('/flashcards'), category: 'navigation' },
    { keys: ['g', 'j'], description: 'Go to Journal', action: () => navigate('/journal'), category: 'navigation' },
    { keys: ['g', 'n'], description: 'Go to Notes', action: () => navigate('/notes'), category: 'navigation' },
    { keys: ['g', 'p'], description: 'Go to Profile', action: () => navigate('/profile'), category: 'navigation' },
    
    // Actions
    { keys: ['p'], description: 'Start Pomodoro Timer', action: () => onStartPomodoro?.(), category: 'actions' },
    { keys: ['l'], description: 'Log Study Session', action: () => onLogSession?.(), category: 'actions' },
    { keys: ['b'], description: 'Toggle Sidebar', action: () => onToggleSidebar?.(), category: 'actions' },
    
    // General
    { keys: ['?'], description: 'Show Keyboard Shortcuts', action: () => setShowHelp(true), category: 'general' },
    { keys: ['Escape'], description: 'Close Modal/Dialog', action: () => setShowHelp(false), category: 'general' },
  ];

  const [keySequence, setKeySequence] = useState<string[]>([]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Ignore if typing in an input
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      e.target instanceof HTMLSelectElement
    ) {
      return;
    }

    const key = e.key.toLowerCase();

    // Handle single key shortcuts
    if (key === '?') {
      e.preventDefault();
      setShowHelp(true);
      return;
    }

    if (key === 'escape') {
      setShowHelp(false);
      setKeySequence([]);
      return;
    }

    // Handle key sequences
    const newSequence = [...keySequence, key].slice(-2);
    setKeySequence(newSequence);

    // Check for matching shortcuts
    const matchingShortcut = shortcuts.find((s) => {
      if (s.keys.length === 1) {
        return s.keys[0] === key;
      }
      return s.keys.length === 2 && s.keys[0] === newSequence[0] && s.keys[1] === newSequence[1];
    });

    if (matchingShortcut) {
      e.preventDefault();
      matchingShortcut.action();
      setKeySequence([]);
    }

    // Clear sequence after timeout
    setTimeout(() => setKeySequence([]), 1000);
  }, [keySequence, shortcuts, navigate, onStartPomodoro, onLogSession, onToggleSidebar]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (!showHelp) return null;

  const groupedShortcuts = shortcuts.reduce((acc, shortcut) => {
    if (!acc[shortcut.category]) acc[shortcut.category] = [];
    acc[shortcut.category].push(shortcut);
    return acc;
  }, {} as Record<string, Shortcut[]>);

  const categoryLabels = {
    navigation: 'Navigation',
    actions: 'Actions',
    general: 'General',
  };

  return (
    <div className="modal-overlay" onClick={() => setShowHelp(false)}>
      <div
        className="modal-content max-w-lg"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-labelledby="shortcuts-title"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 id="shortcuts-title" className="text-xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
            <span className="text-2xl">⌨️</span> Keyboard Shortcuts
          </h2>
          <button
            onClick={() => setShowHelp(false)}
            className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800"
            aria-label="Close"
          >
            <svg className="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-6">
          {Object.entries(groupedShortcuts).map(([category, categoryShortcuts]) => (
            <div key={category}>
              <h3 className="text-xs font-semibold text-surface-500 dark:text-surface-400 uppercase tracking-wide mb-3">
                {categoryLabels[category as keyof typeof categoryLabels]}
              </h3>
              <div className="space-y-2">
                {categoryShortcuts.map((shortcut, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between py-2 px-3 rounded-lg bg-surface-50 dark:bg-surface-800/50"
                  >
                    <span className="text-sm text-surface-700 dark:text-surface-300">
                      {shortcut.description}
                    </span>
                    <div className="flex gap-1">
                      {shortcut.keys.map((key, keyIdx) => (
                        <span key={keyIdx}>
                          <kbd className="px-2 py-1 text-xs font-mono bg-surface-200 dark:bg-surface-700 rounded border border-surface-300 dark:border-surface-600 text-surface-700 dark:text-surface-300">
                            {key === 'Escape' ? 'Esc' : key.toUpperCase()}
                          </kbd>
                          {keyIdx < shortcut.keys.length - 1 && (
                            <span className="mx-1 text-surface-400">then</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-surface-200 dark:border-surface-700">
          <p className="text-xs text-surface-500 dark:text-surface-400 text-center">
            Press <kbd className="px-1.5 py-0.5 bg-surface-200 dark:bg-surface-700 rounded text-xs">?</kbd> anytime to show this help
          </p>
        </div>
      </div>
    </div>
  );
}

