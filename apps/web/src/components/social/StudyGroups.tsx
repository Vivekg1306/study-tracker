import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';

interface StudyGroup {
  id: string;
  name: string;
  description: string;
  is_public: boolean;
  invite_code: string;
  max_members: number;
  created_at: string;
  member_count?: { count: number }[];
  owner?: { id: string; raw_user_meta_data?: { name?: string; avatar_url?: string } };
}

interface GroupMembership {
  role: string;
  joined_at: string;
  group: StudyGroup;
}

export default function StudyGroups() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<StudyGroup | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const queryClient = useQueryClient();

  const { data: myGroups = [], isLoading: loadingMyGroups } = useQuery({
    queryKey: ['my-groups'],
    queryFn: () => api.getMyGroups(),
  });

  const { data: publicGroups = [], isLoading: loadingPublic } = useQuery({
    queryKey: ['public-groups', searchQuery],
    queryFn: () => api.getPublicGroups({ search: searchQuery, limit: 20 }),
  });

  const createGroupMutation = useMutation({
    mutationFn: api.createStudyGroup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-groups'] });
      setShowCreateModal(false);
    },
  });

  const joinGroupMutation = useMutation({
    mutationFn: ({ groupId, inviteCode }: { groupId: string; inviteCode?: string }) =>
      api.joinGroup(groupId, inviteCode),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-groups'] });
      setShowJoinModal(false);
    },
  });

  const leaveGroupMutation = useMutation({
    mutationFn: api.leaveGroup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-groups'] });
    },
  });

  const [newGroup, setNewGroup] = useState({
    name: '',
    description: '',
    isPublic: true,
    maxMembers: 50,
  });

  const [joinCode, setJoinCode] = useState('');

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    createGroupMutation.mutate(newGroup);
  };

  const handleJoinGroup = (group: StudyGroup) => {
    if (group.is_public) {
      joinGroupMutation.mutate({ groupId: group.id });
    } else {
      setSelectedGroup(group);
      setShowJoinModal(true);
    }
  };

  const handleJoinWithCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedGroup) {
      joinGroupMutation.mutate({ groupId: selectedGroup.id, inviteCode: joinCode });
    }
  };

  return (
    <div className="space-y-8">
      {/* My Groups */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-surface-900 dark:text-white">My Groups</h2>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary btn-sm"
          >
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Create Group
          </button>
        </div>

        {loadingMyGroups ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card animate-pulse">
                <div className="h-32 bg-surface-200 dark:bg-surface-700 rounded-lg" />
              </div>
            ))}
          </div>
        ) : myGroups.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myGroups.map((membership: GroupMembership) => (
              <div key={membership.group.id} className="card hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xl font-bold">
                    {membership.group.name.charAt(0).toUpperCase()}
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    membership.role === 'owner' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                    membership.role === 'admin' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
                    'bg-surface-100 text-surface-600 dark:bg-surface-700 dark:text-surface-400'
                  }`}>
                    {membership.role}
                  </span>
                </div>
                <h3 className="font-semibold text-surface-900 dark:text-white mb-1">
                  {membership.group.name}
                </h3>
                <p className="text-sm text-surface-600 dark:text-surface-400 line-clamp-2 mb-4">
                  {membership.group.description || 'No description'}
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-sm text-surface-500">
                    <span>👥</span>
                    <span>{membership.group.member_count?.[0]?.count || 1} members</span>
                  </div>
                  <button
                    onClick={() => setSelectedGroup(membership.group)}
                    className="text-primary-500 hover:text-primary-600 text-sm font-medium"
                  >
                    View →
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card text-center py-12">
            <div className="text-6xl mb-4">👥</div>
            <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-2">
              No groups yet
            </h3>
            <p className="text-surface-600 dark:text-surface-400 mb-4">
              Join a study group or create your own to study with others
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn btn-primary"
            >
              Create Your First Group
            </button>
          </div>
        )}
      </section>

      {/* Discover Groups */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-surface-900 dark:text-white">Discover Groups</h2>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <input
            type="text"
            placeholder="Search groups..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input pl-10"
          />
          <svg className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        {loadingPublic ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card animate-pulse">
                <div className="h-32 bg-surface-200 dark:bg-surface-700 rounded-lg" />
              </div>
            ))}
          </div>
        ) : publicGroups.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {publicGroups.map((group: StudyGroup) => {
              const isJoined = myGroups.some((m: GroupMembership) => m.group.id === group.id);
              return (
                <div key={group.id} className="card hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white text-xl font-bold">
                      {group.name.charAt(0).toUpperCase()}
                    </div>
                    {!group.is_public && (
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-surface-100 text-surface-600 dark:bg-surface-700 dark:text-surface-400">
                        🔒 Private
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-surface-900 dark:text-white mb-1">
                    {group.name}
                  </h3>
                  <p className="text-sm text-surface-600 dark:text-surface-400 line-clamp-2 mb-4">
                    {group.description || 'No description'}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-sm text-surface-500">
                      <span>👥</span>
                      <span>{group.member_count?.[0]?.count || 1} / {group.max_members}</span>
                    </div>
                    {isJoined ? (
                      <span className="text-green-500 text-sm font-medium">✓ Joined</span>
                    ) : (
                      <button
                        onClick={() => handleJoinGroup(group)}
                        disabled={joinGroupMutation.isPending}
                        className="btn btn-secondary btn-sm"
                      >
                        Join
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card text-center py-12">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-2">
              No groups found
            </h3>
            <p className="text-surface-600 dark:text-surface-400">
              Be the first to create a group for this topic!
            </p>
          </div>
        )}
      </section>

      {/* Create Group Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-surface-800 rounded-2xl p-6 w-full max-w-md animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-surface-900 dark:text-white">Create Study Group</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-surface-500 hover:text-surface-700"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                  Group Name
                </label>
                <input
                  type="text"
                  value={newGroup.name}
                  onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
                  placeholder="e.g., JavaScript Enthusiasts"
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                  Description
                </label>
                <textarea
                  value={newGroup.description}
                  onChange={(e) => setNewGroup({ ...newGroup, description: e.target.value })}
                  placeholder="What is this group about?"
                  className="input min-h-[100px]"
                  rows={3}
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-surface-700 dark:text-surface-300">
                  Public Group
                </label>
                <button
                  type="button"
                  onClick={() => setNewGroup({ ...newGroup, isPublic: !newGroup.isPublic })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    newGroup.isPublic ? 'bg-primary-500' : 'bg-surface-300 dark:bg-surface-600'
                  }`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    newGroup.isPublic ? 'translate-x-6' : 'translate-x-1'
                  }`} />
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                  Max Members
                </label>
                <input
                  type="number"
                  value={newGroup.maxMembers}
                  onChange={(e) => setNewGroup({ ...newGroup, maxMembers: parseInt(e.target.value) || 50 })}
                  min={2}
                  max={500}
                  className="input"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createGroupMutation.isPending || !newGroup.name}
                  className="btn btn-primary flex-1"
                >
                  {createGroupMutation.isPending ? 'Creating...' : 'Create Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join with Code Modal */}
      {showJoinModal && selectedGroup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-surface-800 rounded-2xl p-6 w-full max-w-md animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-surface-900 dark:text-white">Join Private Group</h2>
              <button
                onClick={() => setShowJoinModal(false)}
                className="text-surface-500 hover:text-surface-700"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <p className="text-surface-600 dark:text-surface-400 mb-4">
              Enter the invite code to join <strong>{selectedGroup.name}</strong>
            </p>

            <form onSubmit={handleJoinWithCode} className="space-y-4">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Enter invite code"
                className="input text-center text-xl tracking-widest"
                maxLength={12}
                required
              />

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowJoinModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={joinGroupMutation.isPending || !joinCode}
                  className="btn btn-primary flex-1"
                >
                  {joinGroupMutation.isPending ? 'Joining...' : 'Join Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}







