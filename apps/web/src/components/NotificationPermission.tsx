import { useState } from 'react';
import { useNotifications } from '../lib/notifications';

interface NotificationPermissionProps {
  onPermissionChange?: (granted: boolean) => void;
  compact?: boolean;
}

export default function NotificationPermission({ 
  onPermissionChange, 
  compact = false 
}: NotificationPermissionProps) {
  const { permission, isSupported, requestPermission, isGranted, isDenied } = useNotifications();
  const [isRequesting, setIsRequesting] = useState(false);

  const handleRequest = async () => {
    setIsRequesting(true);
    const result = await requestPermission();
    setIsRequesting(false);
    onPermissionChange?.(result === 'granted');
  };

  if (!isSupported) {
    return (
      <div className={`p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 ${compact ? 'text-sm' : ''}`}>
        <div className="flex items-center gap-3">
          <svg className="w-5 h-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-amber-800 dark:text-amber-200">
            Your browser doesn't support notifications
          </p>
        </div>
      </div>
    );
  }

  if (isGranted) {
    return (
      <div className={`p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 ${compact ? 'text-sm' : ''}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center">
            <svg className="w-5 h-5 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <p className="font-medium text-emerald-800 dark:text-emerald-200">
              Notifications Enabled
            </p>
            <p className="text-xs text-emerald-600 dark:text-emerald-400">
              You'll receive study reminders and updates
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isDenied) {
    return (
      <div className={`p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 ${compact ? 'text-sm' : ''}`}>
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/50 flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
          </div>
          <div>
            <p className="font-medium text-red-800 dark:text-red-200">
              Notifications Blocked
            </p>
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">
              To enable notifications, click the lock icon in your browser's address bar and allow notifications for this site.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Default state - permission not requested
  return (
    <div className={`p-4 rounded-xl bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 ${compact ? '' : ''}`}>
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900/50 flex items-center justify-center flex-shrink-0">
          <svg className="w-6 h-6 text-primary-600 dark:text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
        </div>
        <div className="flex-1">
          <h4 className="font-semibold text-surface-900 dark:text-white mb-1">
            Enable Notifications
          </h4>
          <p className="text-sm text-surface-600 dark:text-surface-400 mb-3">
            Get reminders to study, streak alerts, and achievement notifications
          </p>
          <button
            onClick={handleRequest}
            disabled={isRequesting}
            className="btn btn-primary btn-sm"
          >
            {isRequesting ? (
              <>
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Requesting...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                Enable Notifications
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

