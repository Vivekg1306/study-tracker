import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';

interface Partner {
  id: string;
  user1_id: string;
  user2_id: string;
  started_at: string;
  is_active: boolean;
  check_in_frequency: string;
  user1?: { id: string; raw_user_meta_data?: { name?: string; avatar_url?: string } };
  user2?: { id: string; raw_user_meta_data?: { name?: string; avatar_url?: string } };
}

interface PartnerRequest {
  id: string;
  from_user_id: string;
  to_user_id: string;
  message?: string;
  status: string;
  created_at: string;
  from_user?: { id: string; raw_user_meta_data?: { name?: string; avatar_url?: string } };
  to_user?: { id: string; raw_user_meta_data?: { name?: string; avatar_url?: string } };
}

interface UserSearchResult {
  user_id: string;
  display_name: string;
  bio?: string;
  avatar_url?: string;
}

export default function Partners() {
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState<Partner | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const queryClient = useQueryClient();

  const { data: partners = [], isLoading: loadingPartners } = useQuery({
    queryKey: ['partners'],
    queryFn: () => api.getPartners(),
  });

  const { data: requests = [], isLoading: loadingRequests } = useQuery({
    queryKey: ['partner-requests'],
    queryFn: () => api.getPartnerRequests(),
  });

  const { data: searchResults = [], isLoading: searching } = useQuery({
    queryKey: ['user-search', searchQuery],
    queryFn: () => api.searchUsers(searchQuery),
    enabled: searchQuery.length >= 2,
  });

  const sendRequestMutation = useMutation({
    mutationFn: ({ userId, message }: { userId: string; message?: string }) =>
      api.sendPartnerRequest(userId, message),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partner-requests'] });
      setShowSearchModal(false);
      setSearchQuery('');
    },
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'accepted' | 'rejected' }) =>
      api.respondToPartnerRequest(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partner-requests'] });
      queryClient.invalidateQueries({ queryKey: ['partners'] });
    },
  });

  const [checkInData, setCheckInData] = useState({
    mood: 'good',
    goalsCompleted: 0,
    goalsTotal: 3,
    notes: '',
    studyMinutes: 0,
  });

  const checkInMutation = useMutation({
    mutationFn: ({ partnerId, data }: { partnerId: string; data: typeof checkInData }) =>
      api.partnerCheckIn(partnerId, data),
    onSuccess: () => {
      setShowCheckInModal(false);
      setSelectedPartner(null);
    },
  });

  const handleCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPartner) {
      checkInMutation.mutate({ partnerId: selectedPartner.id, data: checkInData });
    }
  };

  const pendingRequests = requests.filter((r: PartnerRequest) => r.status === 'pending');
  const incomingRequests = pendingRequests.filter((r: PartnerRequest) => 
    // This would need proper user ID comparison
    true
  );

  const moods = [
    { value: 'great', emoji: '😄', label: 'Great' },
    { value: 'good', emoji: '🙂', label: 'Good' },
    { value: 'okay', emoji: '😐', label: 'Okay' },
    { value: 'struggling', emoji: '😓', label: 'Struggling' },
  ];

  return (
    <div className="space-y-8">
      {/* Partner Requests */}
      {pendingRequests.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-surface-900 dark:text-white mb-4">
            Partner Requests
          </h2>
          <div className="space-y-3">
            {pendingRequests.map((request: PartnerRequest) => (
              <div key={request.id} className="card flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white text-xl font-bold">
                    {request.from_user?.raw_user_meta_data?.name?.charAt(0) || '?'}
                  </div>
                  <div>
                    <p className="font-medium text-surface-900 dark:text-white">
                      {request.from_user?.raw_user_meta_data?.name || 'Unknown User'}
                    </p>
                    {request.message && (
                      <p className="text-sm text-surface-600 dark:text-surface-400">
                        "{request.message}"
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => respondMutation.mutate({ id: request.id, status: 'rejected' })}
                    disabled={respondMutation.isPending}
                    className="btn btn-secondary btn-sm"
                  >
                    Decline
                  </button>
                  <button
                    onClick={() => respondMutation.mutate({ id: request.id, status: 'accepted' })}
                    disabled={respondMutation.isPending}
                    className="btn btn-primary btn-sm"
                  >
                    Accept
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Current Partners */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-surface-900 dark:text-white">My Partners</h2>
          <button
            onClick={() => setShowSearchModal(true)}
            className="btn btn-primary btn-sm"
          >
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Find Partner
          </button>
        </div>

        {loadingPartners ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="card animate-pulse">
                <div className="h-40 bg-surface-200 dark:bg-surface-700 rounded-lg" />
              </div>
            ))}
          </div>
        ) : partners.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {partners.map((partner: Partner) => {
              // Get the other user in the partnership
              const otherUser = partner.user1 || partner.user2;
              const partnerName = otherUser?.raw_user_meta_data?.name || 'Partner';
              const daysTogether = Math.floor(
                (Date.now() - new Date(partner.started_at).getTime()) / (1000 * 60 * 60 * 24)
              );

              return (
                <div key={partner.id} className="card">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-rose-400 to-rose-600 flex items-center justify-center text-white text-2xl font-bold">
                      {partnerName.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-surface-900 dark:text-white text-lg">
                        {partnerName}
                      </h3>
                      <p className="text-sm text-surface-500">
                        Partners for {daysTogether} days
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                          🔥 Active
                        </span>
                        <span className="text-xs text-surface-500">
                          {partner.check_in_frequency} check-ins
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Stats */}
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="text-center p-3 rounded-xl bg-surface-100 dark:bg-surface-700">
                      <div className="text-2xl font-bold text-primary-500">7</div>
                      <div className="text-xs text-surface-500">Day Streak</div>
                    </div>
                    <div className="text-center p-3 rounded-xl bg-surface-100 dark:bg-surface-700">
                      <div className="text-2xl font-bold text-emerald-500">12</div>
                      <div className="text-xs text-surface-500">Check-ins</div>
                    </div>
                    <div className="text-center p-3 rounded-xl bg-surface-100 dark:bg-surface-700">
                      <div className="text-2xl font-bold text-amber-500">45h</div>
                      <div className="text-xs text-surface-500">Together</div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setSelectedPartner(partner);
                        setShowCheckInModal(true);
                      }}
                      className="btn btn-primary flex-1"
                    >
                      📝 Check In
                    </button>
                    <button className="btn btn-secondary flex-1">
                      💬 Message
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card text-center py-12">
            <div className="text-6xl mb-4">🤝</div>
            <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-2">
              No Accountability Partner Yet
            </h3>
            <p className="text-surface-600 dark:text-surface-400 mb-4 max-w-md mx-auto">
              Find a study buddy to stay motivated and accountable. Check in daily, share progress, and achieve your goals together!
            </p>
            <button
              onClick={() => setShowSearchModal(true)}
              className="btn btn-primary"
            >
              Find a Partner
            </button>
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="card bg-gradient-to-r from-primary-500/10 to-rose-500/10">
        <h3 className="font-semibold text-surface-900 dark:text-white mb-4">
          How Accountability Partners Work
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 flex-shrink-0 rounded-full bg-primary-500 text-white flex items-center justify-center font-bold text-sm">1</div>
            <div className="min-w-0">
              <p className="font-medium text-surface-900 dark:text-white">Find a Partner</p>
              <p className="text-sm text-surface-600 dark:text-surface-400">
                Search for users and send a partner request
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 flex-shrink-0 rounded-full bg-primary-500 text-white flex items-center justify-center font-bold text-sm">2</div>
            <div className="min-w-0">
              <p className="font-medium text-surface-900 dark:text-white">Daily Check-ins</p>
              <p className="text-sm text-surface-600 dark:text-surface-400">
                Share your mood, goals, and study progress
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 flex-shrink-0 rounded-full bg-primary-500 text-white flex items-center justify-center font-bold text-sm">3</div>
            <div className="min-w-0">
              <p className="font-medium text-surface-900 dark:text-white">Stay Motivated</p>
              <p className="text-sm text-surface-600 dark:text-surface-400">
                Support each other and achieve goals together
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Search Modal */}
      {showSearchModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-surface-800 rounded-2xl p-6 w-full max-w-md animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-surface-900 dark:text-white">Find Partner</h2>
              <button
                onClick={() => {
                  setShowSearchModal(false);
                  setSearchQuery('');
                }}
                className="text-surface-500 hover:text-surface-700"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="relative mb-4">
              <input
                type="text"
                placeholder="Search by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input pl-10"
                autoFocus
              />
              <svg className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            <div className="max-h-80 overflow-y-auto space-y-2">
              {searching ? (
                <div className="text-center py-8 text-surface-500">
                  Searching...
                </div>
              ) : searchResults.length > 0 ? (
                searchResults.map((user: UserSearchResult) => (
                  <div key={user.user_id} className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-100 dark:hover:bg-surface-700">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center text-white font-bold">
                        {user.display_name?.charAt(0) || '?'}
                      </div>
                      <div>
                        <p className="font-medium text-surface-900 dark:text-white">
                          {user.display_name}
                        </p>
                        {user.bio && (
                          <p className="text-xs text-surface-500 line-clamp-1">{user.bio}</p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => sendRequestMutation.mutate({ userId: user.user_id })}
                      disabled={sendRequestMutation.isPending}
                      className="btn btn-primary btn-sm"
                    >
                      Request
                    </button>
                  </div>
                ))
              ) : searchQuery.length >= 2 ? (
                <div className="text-center py-8 text-surface-500">
                  No users found
                </div>
              ) : (
                <div className="text-center py-8 text-surface-500">
                  Type at least 2 characters to search
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Check-in Modal */}
      {showCheckInModal && selectedPartner && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-surface-800 rounded-2xl p-6 w-full max-w-md animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-surface-900 dark:text-white">Daily Check-in</h2>
              <button
                onClick={() => {
                  setShowCheckInModal(false);
                  setSelectedPartner(null);
                }}
                className="text-surface-500 hover:text-surface-700"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCheckIn} className="space-y-6">
              {/* Mood */}
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-3">
                  How are you feeling today?
                </label>
                <div className="flex gap-2">
                  {moods.map((mood) => (
                    <button
                      key={mood.value}
                      type="button"
                      onClick={() => setCheckInData({ ...checkInData, mood: mood.value })}
                      className={`flex-1 p-3 rounded-xl border-2 transition-all ${
                        checkInData.mood === mood.value
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                          : 'border-surface-200 dark:border-surface-700'
                      }`}
                    >
                      <div className="text-2xl mb-1">{mood.emoji}</div>
                      <div className="text-xs text-surface-600 dark:text-surface-400">{mood.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Goals */}
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Goals Completed Today
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="0"
                    max={checkInData.goalsTotal}
                    value={checkInData.goalsCompleted}
                    onChange={(e) => setCheckInData({ ...checkInData, goalsCompleted: parseInt(e.target.value) })}
                    className="flex-1"
                  />
                  <span className="text-lg font-bold text-primary-500">
                    {checkInData.goalsCompleted}/{checkInData.goalsTotal}
                  </span>
                </div>
              </div>

              {/* Study Time */}
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Study Time (minutes)
                </label>
                <input
                  type="number"
                  value={checkInData.studyMinutes}
                  onChange={(e) => setCheckInData({ ...checkInData, studyMinutes: parseInt(e.target.value) || 0 })}
                  min="0"
                  className="input"
                  placeholder="How many minutes did you study?"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Notes (optional)
                </label>
                <textarea
                  value={checkInData.notes}
                  onChange={(e) => setCheckInData({ ...checkInData, notes: e.target.value })}
                  className="input min-h-[80px]"
                  placeholder="Share your progress or challenges..."
                  rows={3}
                />
              </div>

              <button
                type="submit"
                disabled={checkInMutation.isPending}
                className="btn btn-primary w-full"
              >
                {checkInMutation.isPending ? 'Submitting...' : 'Submit Check-in'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

