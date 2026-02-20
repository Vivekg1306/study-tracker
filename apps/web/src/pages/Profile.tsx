import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useState } from 'react';

export default function Profile() {
  const queryClient = useQueryClient();
  const [avatarSeed, setAvatarSeed] = useState(Math.random().toString(36).substring(7));

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: () => api.getProfile(),
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => api.updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });

  const generateAvatarMutation = useMutation({
    mutationFn: () => api.generateAvatar(),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      if (data.avatar_seed) {
        setAvatarSeed(data.avatar_seed);
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const data = {
      full_name: formData.get('full_name'),
      display_name: formData.get('display_name'),
      bio: formData.get('bio'),
      location: formData.get('location'),
      timezone: formData.get('timezone'),
      study_goal_hours_per_week: parseInt(formData.get('study_goal_hours_per_week') as string) || null,
      career_goals: formData.get('career_goals'),
    };
    updateMutation.mutate(data);
  };

  const currentAvatarUrl =
    profile?.avatar_url ||
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${avatarSeed}`;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]" role="status" aria-label="Loading profile">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
          <p className="mt-3 text-sm text-surface-500 dark:text-surface-400">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
          <span aria-hidden="true">👤</span> My Profile
        </h1>
        <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 hidden sm:block">
          Manage your account settings
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Avatar Section */}
        <div className="lg:col-span-1 space-y-4 sm:space-y-6">
          <section className="card p-4 sm:p-6 text-center" aria-labelledby="avatar-title">
            <h2 id="avatar-title" className="sr-only">Profile Avatar</h2>
            <img
              src={currentAvatarUrl}
              alt={`Avatar for ${profile?.display_name || profile?.full_name || 'user'}`}
              className="w-24 h-24 sm:w-32 sm:h-32 mx-auto rounded-full mb-4 border-4 border-surface-200 dark:border-surface-700 bg-surface-100 dark:bg-surface-800"
            />
            <h3 className="text-lg sm:text-xl font-bold text-surface-900 dark:text-white mb-1">
              {profile?.display_name || profile?.full_name || 'Student'}
            </h3>
            <p className="text-sm text-surface-500 dark:text-surface-400 mb-4">
              {profile?.location || 'Location not set'}
            </p>
            <button
              onClick={() => generateAvatarMutation.mutate()}
              disabled={generateAvatarMutation.isPending}
              className="btn btn-secondary w-full"
              aria-busy={generateAvatarMutation.isPending}
            >
              {generateAvatarMutation.isPending ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Generating...
                </>
              ) : (
                <>🎲 Random Avatar</>
              )}
            </button>
            <p className="text-[10px] sm:text-xs text-surface-400 dark:text-surface-500 mt-2">
              Avatars by DiceBear
            </p>
          </section>

          {/* Stats */}
          <section className="card p-4 sm:p-5" aria-labelledby="stats-title">
            <h3 id="stats-title" className="font-bold text-surface-900 dark:text-white mb-3">
              Quick Stats
            </h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-surface-500 dark:text-surface-400">Member Since</dt>
                <dd className="text-surface-900 dark:text-white font-medium">
                  {profile?.created_at
                    ? new Date(profile.created_at).toLocaleDateString()
                    : 'Unknown'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-surface-500 dark:text-surface-400">Weekly Goal</dt>
                <dd className="text-surface-900 dark:text-white font-medium">
                  {profile?.study_goal_hours_per_week || 0} hours
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Profile Form */}
        <section className="lg:col-span-2" aria-labelledby="profile-form-title">
          <form onSubmit={handleSubmit} className="card p-4 sm:p-6">
            <h3 id="profile-form-title" className="text-lg font-bold text-surface-900 dark:text-white mb-4 sm:mb-6">
              Profile Information
            </h3>

            <div className="space-y-4 sm:space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="full_name" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                    Full Name
                  </label>
                  <input
                    id="full_name"
                    type="text"
                    name="full_name"
                    defaultValue={profile?.full_name || ''}
                    className="input"
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label htmlFor="display_name" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                    Display Name
                  </label>
                  <input
                    id="display_name"
                    type="text"
                    name="display_name"
                    defaultValue={profile?.display_name || ''}
                    className="input"
                    placeholder="Johnny"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="bio" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Bio
                </label>
                <textarea
                  id="bio"
                  name="bio"
                  rows={3}
                  defaultValue={profile?.bio || ''}
                  className="input resize-none"
                  placeholder="Tell us about yourself..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="location" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                    Location
                  </label>
                  <input
                    id="location"
                    type="text"
                    name="location"
                    defaultValue={profile?.location || ''}
                    className="input"
                    placeholder="New York, USA"
                  />
                </div>

                <div>
                  <label htmlFor="timezone" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                    Timezone
                  </label>
                  <select
                    id="timezone"
                    name="timezone"
                    defaultValue={profile?.timezone || 'UTC'}
                    className="input"
                  >
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">Eastern Time</option>
                    <option value="America/Chicago">Central Time</option>
                    <option value="America/Denver">Mountain Time</option>
                    <option value="America/Los_Angeles">Pacific Time</option>
                    <option value="Europe/London">London</option>
                    <option value="Europe/Paris">Paris</option>
                    <option value="Asia/Tokyo">Tokyo</option>
                    <option value="Asia/Shanghai">Shanghai</option>
                    <option value="Asia/Kolkata">India</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="study_goal" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Study Goal (hours per week)
                </label>
                <input
                  id="study_goal"
                  type="number"
                  name="study_goal_hours_per_week"
                  defaultValue={profile?.study_goal_hours_per_week || 10}
                  className="input"
                  min="1"
                  max="168"
                />
              </div>

              <div>
                <label htmlFor="career_goals" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Career Goals
                </label>
                <textarea
                  id="career_goals"
                  name="career_goals"
                  rows={3}
                  defaultValue={profile?.career_goals || ''}
                  className="input resize-none"
                  placeholder="What are your career aspirations?"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="btn btn-primary w-full sm:w-auto"
                  aria-busy={updateMutation.isPending}
                >
                  {updateMutation.isPending ? (
                    <>
                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Saving...
                    </>
                  ) : (
                    <>💾 Save Profile</>
                  )}
                </button>
              </div>

              {updateMutation.isSuccess && (
                <div className="p-3 rounded-xl bg-accent-emerald/10 dark:bg-accent-emerald/20 border border-accent-emerald/30 text-accent-emerald text-sm text-center" role="status">
                  Profile updated successfully!
                </div>
              )}
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
