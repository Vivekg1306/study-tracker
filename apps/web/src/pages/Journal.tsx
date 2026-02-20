import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useState } from 'react';

export default function Journal() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const queryClient = useQueryClient();

  const { data: entries } = useQuery({
    queryKey: ['journal-entries'],
    queryFn: () => api.getJournalEntries(30),
  });

  const { data: todayEntry } = useQuery({
    queryKey: ['journal-entry', selectedDate],
    queryFn: () => api.getJournalEntry(selectedDate),
  });

  const saveMutation = useMutation({
    mutationFn: (entry: any) => api.createJournalEntry(entry),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal-entries'] });
      queryClient.invalidateQueries({ queryKey: ['journal-entry'] });
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const entry = {
      entry_date: selectedDate,
      mood: formData.get('mood'),
      energy_level: parseInt(formData.get('energy_level') as string),
      what_learned: formData.get('what_learned'),
      challenges: formData.get('challenges'),
      wins: formData.get('wins'),
      goals_tomorrow: formData.get('goals_tomorrow'),
      reflection: formData.get('reflection'),
      study_time_minutes: parseInt(formData.get('study_time_minutes') as string) || 0,
    };
    saveMutation.mutate(entry);
  };

  const moods = [
    { value: 'great', label: 'Great', emoji: '😊' },
    { value: 'good', label: 'Good', emoji: '🙂' },
    { value: 'okay', label: 'Okay', emoji: '😐' },
    { value: 'struggling', label: 'Struggling', emoji: '😟' },
    { value: 'need_break', label: 'Need', emoji: '😫' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
          <span aria-hidden="true">📔</span> Study Journal
        </h1>
        <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 hidden sm:block">
          Reflect on your learning journey
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Entry Form */}
        <section className="lg:col-span-2" aria-labelledby="journal-form-title">
          <div className="card p-4 sm:p-6">
            <h2 id="journal-form-title" className="sr-only">Journal Entry Form</h2>
            
            {/* Date picker */}
            <div className="mb-4 sm:mb-6">
              <label htmlFor="entry-date" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                Date
              </label>
              <input
                id="entry-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="input max-w-xs"
              />
            </div>

            <form onSubmit={handleSave} className="space-y-4 sm:space-y-5">
              {/* Mood */}
              <fieldset>
                <legend className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  How are you feeling?
                </legend>
                <div className="grid grid-cols-5 gap-2">
                  {moods.map((mood) => (
                    <label key={mood.value} className="cursor-pointer">
                      <input
                        type="radio"
                        name="mood"
                        value={mood.value}
                        defaultChecked={todayEntry?.mood === mood.value}
                        className="sr-only peer"
                      />
                      <div className="text-center p-2 sm:p-3 border-2 border-surface-200 dark:border-surface-700 rounded-xl peer-checked:border-primary-500 peer-checked:bg-primary-50 dark:peer-checked:bg-primary-900/20 hover:bg-surface-50 dark:hover:bg-surface-800 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500 peer-focus-visible:ring-offset-2">
                        <div className="text-xl sm:text-2xl mb-0.5 sm:mb-1" aria-hidden="true">{mood.emoji}</div>
                        <div className="text-[10px] sm:text-xs text-surface-600 dark:text-surface-400">{mood.label}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </fieldset>

              {/* Energy Level */}
              <div>
                <label htmlFor="energy-level" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Energy Level (1-5)
                </label>
                <input
                  id="energy-level"
                  type="range"
                  name="energy_level"
                  min="1"
                  max="5"
                  defaultValue={todayEntry?.energy_level || 3}
                  className="w-full h-2 bg-surface-200 dark:bg-surface-700 rounded-lg appearance-none cursor-pointer accent-primary-600"
                  aria-valuemin={1}
                  aria-valuemax={5}
                />
                <div className="flex justify-between text-xs text-surface-400 dark:text-surface-500 mt-1">
                  <span>Low</span>
                  <span>High</span>
                </div>
              </div>

              {/* Study Time */}
              <div>
                <label htmlFor="study-time" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Study Time (minutes)
                </label>
                <input
                  id="study-time"
                  type="number"
                  name="study_time_minutes"
                  defaultValue={todayEntry?.study_time_minutes || 0}
                  className="input"
                  placeholder="e.g., 120"
                  min="0"
                />
              </div>

              {/* What I Learned */}
              <div>
                <label htmlFor="what-learned" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  What I Learned Today
                </label>
                <textarea
                  id="what-learned"
                  name="what_learned"
                  rows={3}
                  defaultValue={todayEntry?.what_learned || ''}
                  className="input resize-none"
                  placeholder="Key concepts, insights, or skills..."
                />
              </div>

              {/* Challenges */}
              <div>
                <label htmlFor="challenges" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Challenges I Faced
                </label>
                <textarea
                  id="challenges"
                  name="challenges"
                  rows={2}
                  defaultValue={todayEntry?.challenges || ''}
                  className="input resize-none"
                  placeholder="Difficult topics or problems..."
                />
              </div>

              {/* Wins */}
              <div>
                <label htmlFor="wins" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Today's Wins <span aria-hidden="true">🎉</span>
                </label>
                <textarea
                  id="wins"
                  name="wins"
                  rows={2}
                  defaultValue={todayEntry?.wins || ''}
                  className="input resize-none"
                  placeholder="Accomplishments, breakthroughs..."
                />
              </div>

              {/* Goals Tomorrow */}
              <div>
                <label htmlFor="goals-tomorrow" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Goals for Tomorrow
                </label>
                <textarea
                  id="goals-tomorrow"
                  name="goals_tomorrow"
                  rows={2}
                  defaultValue={todayEntry?.goals_tomorrow || ''}
                  className="input resize-none"
                  placeholder="What do you want to accomplish?"
                />
              </div>

              {/* Reflection */}
              <div>
                <label htmlFor="reflection" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Additional Thoughts
                </label>
                <textarea
                  id="reflection"
                  name="reflection"
                  rows={3}
                  defaultValue={todayEntry?.reflection || ''}
                  className="input resize-none"
                  placeholder="Any other reflections or notes..."
                />
              </div>

              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="btn btn-primary w-full"
                aria-busy={saveMutation.isPending}
              >
                {saveMutation.isPending ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Saving...
                  </>
                ) : (
                  <>
                    <span aria-hidden="true">💾</span> Save Entry
                  </>
                )}
              </button>

              {saveMutation.isSuccess && (
                <div className="p-3 rounded-xl bg-accent-emerald/10 dark:bg-accent-emerald/20 border border-accent-emerald/30 text-accent-emerald text-sm text-center" role="status">
                  Entry saved successfully!
                </div>
              )}
            </form>
          </div>
        </section>

        {/* Recent Entries */}
        <aside aria-labelledby="recent-entries-title">
          <div className="card p-4 sm:p-5 sticky top-20">
            <h2 id="recent-entries-title" className="text-base sm:text-lg font-bold text-surface-900 dark:text-white mb-4">
              Recent Entries
            </h2>
            <ul className="space-y-2 max-h-[400px] sm:max-h-[500px] lg:max-h-[600px] overflow-y-auto" role="list">
              {entries && entries.length > 0 ? (
                entries.map((entry: any) => (
                  <li key={entry.id}>
                    <button
                      className={`w-full text-left p-3 border rounded-xl transition-all hover:border-primary-500 dark:hover:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                        entry.entry_date === selectedDate
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                          : 'border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-800'
                      }`}
                      onClick={() => setSelectedDate(entry.entry_date)}
                      aria-current={entry.entry_date === selectedDate ? 'true' : undefined}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <time className="text-sm font-semibold text-surface-900 dark:text-white">
                          {new Date(entry.entry_date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </time>
                        <span className="text-xl" aria-hidden="true">
                          {moods.find((m) => m.value === entry.mood)?.emoji}
                        </span>
                      </div>
                      {entry.what_learned && (
                        <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400 line-clamp-2">
                          {entry.what_learned}
                        </p>
                      )}
                      <div className="mt-2 flex gap-3 text-[10px] sm:text-xs text-surface-400 dark:text-surface-500">
                        {entry.study_time_minutes > 0 && (
                          <span className="flex items-center gap-1">
                            <span aria-hidden="true">⏱️</span> {entry.study_time_minutes}min
                          </span>
                        )}
                        {entry.energy_level && (
                          <span className="flex items-center gap-1">
                            <span aria-hidden="true">⚡</span> {entry.energy_level}/5
                          </span>
                        )}
                      </div>
                    </button>
                  </li>
                ))
              ) : (
                <li className="text-center py-8 text-surface-400 dark:text-surface-500">
                  <p className="text-sm">No entries yet</p>
                  <p className="text-xs mt-1">Start journaling today!</p>
                </li>
              )}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
