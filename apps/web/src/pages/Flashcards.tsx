import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export default function Flashcards() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [filter, setFilter] = useState<'all' | 'due' | 'learned'>('all');
  const [reviewingCard, setReviewingCard] = useState<any>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const queryClient = useQueryClient();

  const { data: skills } = useQuery({
    queryKey: ['skills'],
    queryFn: () => api.getSkills(),
  });

  const { data: flashcardsData } = useQuery({
    queryKey: ['flashcards', filter],
    queryFn: () => {
      if (filter === 'due') return api.getDueFlashcards();
      return api.getFlashcards();
    },
  });

  // Handle both array and object responses
  const flashcards = Array.isArray(flashcardsData) 
    ? flashcardsData 
    : (flashcardsData as any)?.flashcards || [];

  const { data: stats } = useQuery({
    queryKey: ['flashcard-stats'],
    queryFn: () => api.getFlashcardStats(),
  });

  const createFlashcardMutation = useMutation({
    mutationFn: (data: { question: string; answer: string; skillId?: string }) =>
      api.createFlashcard(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['flashcards'] });
      queryClient.invalidateQueries({ queryKey: ['flashcard-stats'] });
      setShowCreateModal(false);
      setQuestion('');
      setAnswer('');
      setSelectedSkillId('');
    },
  });

  const reviewFlashcardMutation = useMutation({
    mutationFn: ({ id, quality }: { id: string; quality: number }) =>
      api.reviewFlashcard(id, quality),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['flashcards'] });
      queryClient.invalidateQueries({ queryKey: ['flashcard-stats'] });
      setReviewingCard(null);
      setShowAnswer(false);
    },
  });

  const handleCreateFlashcard = (e: React.FormEvent) => {
    e.preventDefault();
    createFlashcardMutation.mutate({
      question,
      answer,
      skillId: selectedSkillId || undefined,
    });
  };

  const handleReview = (quality: number) => {
    if (reviewingCard) {
      reviewFlashcardMutation.mutate({ id: reviewingCard.id, quality });
    }
  };

  const startReview = () => {
    if (!flashcards || !Array.isArray(flashcards)) {
      console.error('Flashcards data is not an array:', flashcards);
      return;
    }
    const dueCards = flashcards.filter((card: any) => 
      new Date(card.next_review) <= new Date()
    );
    if (dueCards.length > 0) {
      setReviewingCard(dueCards[0]);
      setShowAnswer(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
            <span aria-hidden="true">🗂️</span> Flashcards
          </h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
            Review and memorize with spaced repetition
          </p>
        </div>
        <button 
          onClick={() => setShowCreateModal(true)} 
          className="btn btn-primary w-full sm:w-auto"
          aria-label="Create new flashcard"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Flashcard
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4" role="region" aria-label="Flashcard statistics">
          <article className="card p-4 sm:p-5 text-center">
            <div className="text-xl sm:text-2xl mb-1 sm:mb-2" aria-hidden="true">📚</div>
            <div className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-white">
              {stats.total}
            </div>
            <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">Total Cards</div>
          </article>
          <article className="card p-4 sm:p-5 text-center">
            <div className="text-xl sm:text-2xl mb-1 sm:mb-2" aria-hidden="true">⏰</div>
            <div className="text-xl sm:text-2xl font-bold text-accent-orange">
              {stats.due}
            </div>
            <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">Due Today</div>
          </article>
          <article className="card p-4 sm:p-5 text-center">
            <div className="text-xl sm:text-2xl mb-1 sm:mb-2" aria-hidden="true">✅</div>
            <div className="text-xl sm:text-2xl font-bold text-accent-emerald">
              {stats.learned}
            </div>
            <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">Learned</div>
          </article>
          <article className="card p-4 sm:p-5 text-center">
            <div className="text-xl sm:text-2xl mb-1 sm:mb-2" aria-hidden="true">🔥</div>
            <div className="text-xl sm:text-2xl font-bold text-accent-rose">
              {stats.streak || 0}
            </div>
            <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400">Day Streak</div>
          </article>
        </div>
      )}

      {/* Review Section */}
      {stats && stats.due > 0 && !reviewingCard && (
        <div className="card p-4 sm:p-5 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 border-amber-200 dark:border-amber-800/50" role="alert">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-surface-900 dark:text-white mb-1">
                <span aria-hidden="true">📝</span> {stats.due} cards ready for review!
              </h2>
              <p className="text-sm text-surface-600 dark:text-surface-400">
                Keep your memory fresh with today's review session
              </p>
            </div>
            <button onClick={startReview} className="btn btn-primary w-full sm:w-auto flex-shrink-0">
              Start Review
            </button>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter flashcards">
        <button
          onClick={() => setFilter('all')}
          role="tab"
          aria-selected={filter === 'all'}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-primary-500 ${
            filter === 'all'
              ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/25'
              : 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-surface-700'
          }`}
        >
          All ({flashcards?.length || 0})
        </button>
        <button
          onClick={() => setFilter('due')}
          role="tab"
          aria-selected={filter === 'due'}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-primary-500 ${
            filter === 'due'
              ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/25'
              : 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 hover:bg-surface-200 dark:hover:bg-surface-700'
          }`}
        >
          Due ({stats?.due || 0})
        </button>
      </div>

      {/* Flashcards Grid */}
      {flashcards && flashcards.length > 0 ? (
        <ul className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" role="list" aria-label="Flashcards list">
          {flashcards.map((card: any) => (
            <li key={card.id}>
              <button
                className="card p-4 sm:p-5 w-full text-left hover:shadow-lg dark:hover:shadow-xl transition-all hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-surface-900"
                onClick={() => {
                  setReviewingCard(card);
                  setShowAnswer(false);
                }}
                aria-label={`Review flashcard: ${card.question}`}
              >
                <div className="mb-3">
                  <div className="text-sm font-medium text-surface-900 dark:text-white mb-2 line-clamp-2">
                    Q: {card.question}
                  </div>
                  <div className="text-xs sm:text-sm text-surface-500 dark:text-surface-400 line-clamp-2">
                    A: {card.answer.substring(0, 60)}
                    {card.answer.length > 60 ? '...' : ''}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] sm:text-xs text-surface-400 dark:text-surface-500 pt-3 border-t border-surface-200 dark:border-surface-700">
                  <span className="flex items-center gap-1">
                    {new Date(card.next_review) <= new Date() ? (
                      <><span aria-hidden="true">⏰</span> Due now</>
                    ) : (
                      <><span aria-hidden="true">📅</span> Upcoming</>
                    )}
                  </span>
                  <span>
                    Box {card.box || 1} • EF: {card.easiness_factor?.toFixed(2) || '2.50'}
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="card p-8 sm:p-12 text-center">
          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 rounded-full bg-surface-100 dark:bg-surface-800 flex items-center justify-center">
            <span className="text-3xl sm:text-4xl" aria-hidden="true">🗂️</span>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold text-surface-900 dark:text-white mb-2">
            No Flashcards Yet
          </h2>
          <p className="text-sm text-surface-500 dark:text-surface-400 mb-6 max-w-sm mx-auto">
            Create flashcards or generate them from your notes!
          </p>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            Create First Flashcard
          </button>
        </div>
      )}

      {/* Review Modal */}
      {reviewingCard && (
        <div 
          className="modal-overlay" 
          onClick={() => setReviewingCard(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
        >
          <div
            className="modal-content max-w-lg sm:max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center">
              <div id="review-modal-title" className="text-sm text-surface-500 dark:text-surface-400 mb-4">
                Flashcard Review
              </div>

              <div className="mb-6 sm:mb-8">
                <h3 className="text-lg sm:text-xl font-semibold text-surface-900 dark:text-white mb-4 sm:mb-6">
                  {reviewingCard.question}
                </h3>

                {showAnswer ? (
                  <div className="bg-accent-emerald/10 dark:bg-accent-emerald/20 border border-accent-emerald/30 rounded-xl p-4 sm:p-6 mb-6">
                    <p className="text-sm sm:text-base text-surface-900 dark:text-white">{reviewingCard.answer}</p>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowAnswer(true)}
                    className="btn btn-primary mb-6"
                    aria-label="Reveal answer"
                  >
                    Show Answer
                  </button>
                )}
              </div>

              {showAnswer && (
                <div>
                  <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400 mb-4">
                    How well did you remember?
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      onClick={() => handleReview(0)}
                      className="btn text-white text-sm py-2.5 bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 shadow-lg shadow-red-500/25"
                      aria-label="Rate as forgot"
                    >
                      Forgot
                    </button>
                    <button
                      onClick={() => handleReview(3)}
                      className="btn text-white text-sm py-2.5 bg-gradient-to-br from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 shadow-lg shadow-orange-500/25"
                      aria-label="Rate as hard"
                    >
                      Hard
                    </button>
                    <button
                      onClick={() => handleReview(4)}
                      className="btn text-white text-sm py-2.5 bg-gradient-to-br from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 shadow-lg shadow-primary-500/25"
                      aria-label="Rate as good"
                    >
                      Good
                    </button>
                    <button
                      onClick={() => handleReview(5)}
                      className="btn text-white text-sm py-2.5 bg-gradient-to-br from-accent-emerald to-green-600 hover:from-green-600 hover:to-green-700 shadow-lg shadow-emerald-500/25"
                      aria-label="Rate as easy"
                    >
                      Easy
                    </button>
                  </div>
                </div>
              )}

              <button
                onClick={() => setReviewingCard(null)}
                className="mt-6 text-sm text-surface-500 dark:text-surface-400 hover:text-surface-700 dark:hover:text-surface-200 transition-colors"
                aria-label="Close review"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Flashcard Modal */}
      {showCreateModal && (
        <div 
          className="modal-overlay" 
          onClick={() => setShowCreateModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-modal-title"
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="create-modal-title" className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-white mb-4">
              Create Flashcard
            </h2>

            <form onSubmit={handleCreateFlashcard} className="space-y-4">
              <div>
                <label htmlFor="flashcard-question" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Question
                </label>
                <textarea
                  id="flashcard-question"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="What is the question?"
                  className="input resize-none"
                  rows={2}
                  required
                  aria-required="true"
                />
              </div>

              <div>
                <label htmlFor="flashcard-answer" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Answer
                </label>
                <textarea
                  id="flashcard-answer"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="What is the answer?"
                  className="input resize-none"
                  rows={3}
                  required
                  aria-required="true"
                />
              </div>

              <div>
                <label htmlFor="flashcard-skill" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Link to Skill (Optional)
                </label>
                <select
                  id="flashcard-skill"
                  value={selectedSkillId}
                  onChange={(e) => setSelectedSkillId(e.target.value)}
                  className="input"
                >
                  <option value="">None</option>
                  {skills?.map((skill: any) => (
                    <option key={skill.id} value={skill.id}>
                      {skill.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createFlashcardMutation.isPending}
                  className="btn btn-primary flex-1"
                  aria-busy={createFlashcardMutation.isPending}
                >
                  {createFlashcardMutation.isPending ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
