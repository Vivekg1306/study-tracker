import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';

interface CommunityDeck {
  id: string;
  title: string;
  description?: string;
  category?: string;
  tags: string[];
  difficulty: string;
  cards_count: number;
  downloads_count: number;
  likes_count: number;
  average_rating: number;
  ratings_count: number;
  is_published: boolean;
  created_at: string;
  creator?: { id: string; raw_user_meta_data?: { name?: string } };
  isDownloaded?: boolean;
  isLiked?: boolean;
}

export default function CommunityDecks() {
  const [activeTab, setActiveTab] = useState<'browse' | 'my' | 'downloaded'>('browse');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedDeck, setSelectedDeck] = useState<CommunityDeck | null>(null);
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    difficulty: '',
    sortBy: 'downloads_count',
  });
  const queryClient = useQueryClient();

  const { data: decks = [], isLoading } = useQuery({
    queryKey: ['community-decks', filters],
    queryFn: () => api.getCommunityDecks(filters),
    enabled: activeTab === 'browse',
  });

  const { data: myDecks = [], isLoading: loadingMy } = useQuery({
    queryKey: ['my-decks'],
    queryFn: () => api.getMyCreatedDecks(),
    enabled: activeTab === 'my',
  });

  const { data: downloadedDecks = [], isLoading: loadingDownloaded } = useQuery({
    queryKey: ['downloaded-decks'],
    queryFn: () => api.getMyDownloadedDecks(),
    enabled: activeTab === 'downloaded',
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['deck-categories'],
    queryFn: () => api.getDeckCategories(),
  });

  const { data: featuredDecks = [] } = useQuery({
    queryKey: ['featured-decks'],
    queryFn: () => api.getFeaturedDecks(),
  });

  const downloadMutation = useMutation({
    mutationFn: api.downloadDeck,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community-decks'] });
      queryClient.invalidateQueries({ queryKey: ['downloaded-decks'] });
    },
  });

  const likeMutation = useMutation({
    mutationFn: api.likeDeck,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community-decks'] });
    },
  });

  const createDeckMutation = useMutation({
    mutationFn: api.createCommunityDeck,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-decks'] });
      setShowCreateModal(false);
    },
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, publish }: { id: string; publish: boolean }) =>
      api.publishDeck(id, publish),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-decks'] });
      queryClient.invalidateQueries({ queryKey: ['community-decks'] });
    },
  });

  const [newDeck, setNewDeck] = useState({
    title: '',
    description: '',
    category: '',
    difficulty: 'intermediate',
    cards: [{ front: '', back: '' }],
  });

  const handleCreateDeck = (e: React.FormEvent) => {
    e.preventDefault();
    const validCards = newDeck.cards.filter(c => c.front && c.back);
    createDeckMutation.mutate({ ...newDeck, cards: validCards });
  };

  const addCard = () => {
    setNewDeck({ ...newDeck, cards: [...newDeck.cards, { front: '', back: '' }] });
  };

  const updateCard = (index: number, field: 'front' | 'back', value: string) => {
    const cards = [...newDeck.cards];
    cards[index][field] = value;
    setNewDeck({ ...newDeck, cards });
  };

  const removeCard = (index: number) => {
    const cards = newDeck.cards.filter((_, i) => i !== index);
    setNewDeck({ ...newDeck, cards: cards.length > 0 ? cards : [{ front: '', back: '' }] });
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900/30';
      case 'intermediate': return 'text-amber-600 bg-amber-100 dark:text-amber-400 dark:bg-amber-900/30';
      case 'advanced': return 'text-orange-600 bg-orange-100 dark:text-orange-400 dark:bg-orange-900/30';
      case 'expert': return 'text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900/30';
      default: return 'text-surface-600 bg-surface-100';
    }
  };

  const renderStars = (rating: number) => {
    return '⭐'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));
  };

  const renderDecks = (deckList: CommunityDeck[], loading: boolean) => {
    if (loading) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-40 bg-surface-200 dark:bg-surface-700 rounded-lg" />
            </div>
          ))}
        </div>
      );
    }

    if (deckList.length === 0) {
      return (
        <div className="card text-center py-12">
          <div className="text-6xl mb-4">📚</div>
          <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-2">
            No Decks Found
          </h3>
          <p className="text-surface-600 dark:text-surface-400 mb-4">
            {activeTab === 'my' 
              ? "You haven't created any decks yet" 
              : activeTab === 'downloaded'
              ? "You haven't downloaded any decks yet"
              : "No decks match your search criteria"}
          </p>
          {activeTab === 'my' && (
            <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
              Create Your First Deck
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {deckList.map((deck: CommunityDeck) => (
          <div key={deck.id} className="card hover:shadow-lg transition-all group">
            {/* Header with gradient */}
            <div className="h-24 -mx-6 -mt-6 mb-4 bg-gradient-to-r from-primary-500 to-purple-500 rounded-t-2xl relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10" />
              <div className="absolute bottom-3 left-4 right-4">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(deck.difficulty)}`}>
                  {deck.difficulty}
                </span>
              </div>
            </div>

            <h3 className="font-semibold text-surface-900 dark:text-white mb-1 line-clamp-1">
              {deck.title}
            </h3>
            <p className="text-sm text-surface-600 dark:text-surface-400 line-clamp-2 mb-3 min-h-[40px]">
              {deck.description || 'No description'}
            </p>

            {/* Stats */}
            <div className="flex items-center gap-4 text-sm text-surface-500 mb-4">
              <span className="flex items-center gap-1">
                <span>📇</span> {deck.cards_count} cards
              </span>
              <span className="flex items-center gap-1">
                <span>⬇️</span> {deck.downloads_count}
              </span>
              {deck.ratings_count > 0 && (
                <span className="flex items-center gap-1">
                  <span>⭐</span> {deck.average_rating.toFixed(1)}
                </span>
              )}
            </div>

            {/* Creator & Category */}
            <div className="flex items-center justify-between text-xs text-surface-500 mb-4">
              <span>by {deck.creator?.raw_user_meta_data?.name || 'Unknown'}</span>
              {deck.category && (
                <span className="px-2 py-1 rounded-full bg-surface-100 dark:bg-surface-700">
                  {deck.category}
                </span>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              {activeTab === 'my' ? (
                <>
                  <button
                    onClick={() => publishMutation.mutate({ id: deck.id, publish: !deck.is_published })}
                    className={`btn btn-sm flex-1 ${deck.is_published ? 'btn-secondary' : 'btn-primary'}`}
                  >
                    {deck.is_published ? 'Unpublish' : 'Publish'}
                  </button>
                  <button className="btn btn-secondary btn-sm flex-1">
                    Edit
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => downloadMutation.mutate(deck.id)}
                    disabled={deck.isDownloaded}
                    className="btn btn-primary btn-sm flex-1"
                  >
                    {deck.isDownloaded ? '✓ Saved' : 'Download'}
                  </button>
                  <button
                    onClick={() => likeMutation.mutate(deck.id)}
                    className={`btn btn-sm ${deck.isLiked ? 'btn-secondary' : 'btn-secondary'}`}
                  >
                    ❤️ {deck.likes_count}
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-2 border-b border-surface-200 dark:border-surface-700">
        {[
          { id: 'browse' as const, label: 'Browse', icon: '🔍' },
          { id: 'my' as const, label: 'My Decks', icon: '📝' },
          { id: 'downloaded' as const, label: 'Downloaded', icon: '⬇️' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 font-medium transition-colors border-b-2 -mb-px ${
              activeTab === tab.id
                ? 'text-primary-500 border-primary-500'
                : 'text-surface-500 border-transparent hover:text-surface-700'
            }`}
          >
            <span className="mr-2">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
        <button
          onClick={() => setShowCreateModal(true)}
          className="ml-auto btn btn-primary btn-sm"
        >
          + Create Deck
        </button>
      </div>

      {/* Browse Tab - Filters */}
      {activeTab === 'browse' && (
        <div className="card">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <input
                type="text"
                placeholder="Search decks..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="input"
              />
            </div>
            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="input"
            >
              <option value="">All Categories</option>
              {categories.map((cat: string) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <select
              value={filters.sortBy}
              onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
              className="input"
            >
              <option value="downloads_count">Most Downloaded</option>
              <option value="average_rating">Highest Rated</option>
              <option value="created_at">Newest</option>
              <option value="likes_count">Most Liked</option>
            </select>
          </div>
        </div>
      )}

      {/* Featured Decks */}
      {activeTab === 'browse' && featuredDecks.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-surface-900 dark:text-white mb-4">
            ⭐ Featured Decks
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
            {featuredDecks.map((deck: CommunityDeck) => (
              <div key={deck.id} className="card min-w-[300px] bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border-amber-200 dark:border-amber-800">
                <div className="flex items-start gap-3">
                  <div className="text-4xl">🏆</div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-surface-900 dark:text-white">{deck.title}</h3>
                    <p className="text-sm text-surface-600 dark:text-surface-400 line-clamp-2">
                      {deck.description}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-sm">
                      <span>📇 {deck.cards_count}</span>
                      <span>⭐ {deck.average_rating.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Deck List */}
      {activeTab === 'browse' && renderDecks(decks, isLoading)}
      {activeTab === 'my' && renderDecks(myDecks, loadingMy)}
      {activeTab === 'downloaded' && renderDecks(downloadedDecks.map((d: any) => d.deck), loadingDownloaded)}

      {/* Create Deck Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-surface-800 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-surface-900 dark:text-white">Create Flashcard Deck</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-surface-500 hover:text-surface-700"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCreateDeck} className="space-y-6">
              {/* Deck Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={newDeck.title}
                    onChange={(e) => setNewDeck({ ...newDeck, title: e.target.value })}
                    placeholder="e.g., JavaScript Fundamentals"
                    className="input"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                    Description
                  </label>
                  <textarea
                    value={newDeck.description}
                    onChange={(e) => setNewDeck({ ...newDeck, description: e.target.value })}
                    placeholder="Describe your deck..."
                    className="input min-h-[80px]"
                    rows={2}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={newDeck.category}
                    onChange={(e) => setNewDeck({ ...newDeck, category: e.target.value })}
                    placeholder="e.g., Programming"
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                    Difficulty
                  </label>
                  <select
                    value={newDeck.difficulty}
                    onChange={(e) => setNewDeck({ ...newDeck, difficulty: e.target.value })}
                    className="input"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                    <option value="expert">Expert</option>
                  </select>
                </div>
              </div>

              {/* Cards */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300">
                    Cards ({newDeck.cards.length})
                  </label>
                  <button type="button" onClick={addCard} className="btn btn-secondary btn-sm">
                    + Add Card
                  </button>
                </div>
                <div className="space-y-4 max-h-60 overflow-y-auto">
                  {newDeck.cards.map((card, index) => (
                    <div key={index} className="p-4 rounded-xl bg-surface-100 dark:bg-surface-700 relative">
                      <button
                        type="button"
                        onClick={() => removeCard(index)}
                        className="absolute top-2 right-2 text-surface-400 hover:text-red-500"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Front</label>
                          <textarea
                            value={card.front}
                            onChange={(e) => updateCard(index, 'front', e.target.value)}
                            placeholder="Question..."
                            className="input text-sm min-h-[80px] resize-none"
                            rows={3}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">Back</label>
                          <textarea
                            value={card.back}
                            onChange={(e) => updateCard(index, 'back', e.target.value)}
                            placeholder="Answer..."
                            className="input text-sm min-h-[80px] resize-none"
                            rows={3}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-surface-200 dark:border-surface-700">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createDeckMutation.isPending || !newDeck.title || newDeck.cards.every(c => !c.front || !c.back)}
                  className="btn btn-primary flex-1"
                >
                  {createDeckMutation.isPending ? 'Creating...' : 'Create Deck'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


