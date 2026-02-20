// Desktop Notification Service for Study Tracker

export type NotificationType = 
  | 'study-reminder'
  | 'streak-alert'
  | 'achievement'
  | 'daily-challenge'
  | 'break-time'
  | 'session-complete'
  | 'goal-progress';

interface NotificationOptions {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: Record<string, any>;
  actions?: Array<{ action: string; title: string }>;
  requireInteraction?: boolean;
  silent?: boolean;
}

class NotificationService {
  private permission: NotificationPermission = 'default';
  private swRegistration: ServiceWorkerRegistration | null = null;

  constructor() {
    if ('Notification' in window) {
      this.permission = Notification.permission;
    }
    this.initServiceWorker();
  }

  private async initServiceWorker() {
    if ('serviceWorker' in navigator) {
      try {
        this.swRegistration = await navigator.serviceWorker.ready;
      } catch (error) {
        console.error('Service worker not available:', error);
      }
    }
  }

  // Check if notifications are supported
  isSupported(): boolean {
    return 'Notification' in window;
  }

  // Get current permission status
  getPermission(): NotificationPermission {
    return this.permission;
  }

  // Request notification permission
  async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) {
      console.warn('Notifications not supported');
      return 'denied';
    }

    try {
      this.permission = await Notification.requestPermission();
      return this.permission;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return 'denied';
    }
  }

  // Check if permission is granted
  isPermissionGranted(): boolean {
    return this.permission === 'granted';
  }

  // Send a notification
  async send(type: NotificationType, options: NotificationOptions): Promise<boolean> {
    if (!this.isPermissionGranted()) {
      console.warn('Notification permission not granted');
      return false;
    }

    const defaultIcon = '/icons/icon-192x192.svg';
    const defaultBadge = '/vite.svg';

    const notificationOptions: NotificationOptions = {
      icon: options.icon || defaultIcon,
      badge: options.badge || defaultBadge,
      tag: options.tag || type,
      data: { type, url: '/dashboard', ...options.data },
      ...options,
    };

    try {
      // Use service worker for better reliability
      if (this.swRegistration) {
        await this.swRegistration.showNotification(options.title, {
          body: options.body,
          icon: notificationOptions.icon,
          badge: notificationOptions.badge,
          tag: notificationOptions.tag,
          data: notificationOptions.data,
          requireInteraction: options.requireInteraction ?? false,
          silent: options.silent ?? false,
          actions: options.actions,
        } as NotificationOptions);
      } else {
        // Fallback to regular notification
        new Notification(options.title, {
          body: options.body,
          icon: notificationOptions.icon,
          tag: notificationOptions.tag,
          data: notificationOptions.data,
          silent: options.silent ?? false,
        });
      }
      return true;
    } catch (error) {
      console.error('Error sending notification:', error);
      return false;
    }
  }

  // Pre-defined notification templates
  async sendStudyReminder(message?: string) {
    return this.send('study-reminder', {
      title: '📚 Time to Study!',
      body: message || "Don't break your streak! Start a study session now.",
      requireInteraction: true,
      actions: [
        { action: 'start', title: 'Start Session' },
        { action: 'dismiss', title: 'Later' },
      ],
    });
  }

  async sendStreakAlert(currentStreak: number) {
    return this.send('streak-alert', {
      title: '🔥 Streak in Danger!',
      body: `Your ${currentStreak}-day streak is about to end. Study now to keep it alive!`,
      requireInteraction: true,
      actions: [
        { action: 'start', title: 'Save Streak' },
        { action: 'dismiss', title: 'Dismiss' },
      ],
    });
  }

  async sendAchievementUnlocked(title: string, description: string) {
    return this.send('achievement', {
      title: '🏆 Achievement Unlocked!',
      body: `${title}: ${description}`,
      data: { url: '/achievements' },
    });
  }

  async sendDailyChallenge(challenge: string, xp: number) {
    return this.send('daily-challenge', {
      title: '🎯 New Daily Challenge!',
      body: `${challenge} (+${xp} XP)`,
      data: { url: '/dashboard' },
    });
  }

  async sendBreakTime(breakDuration: number) {
    return this.send('break-time', {
      title: '☕ Break Time!',
      body: `Great work! Take a ${breakDuration}-minute break to recharge.`,
      silent: true,
    });
  }

  async sendSessionComplete(duration: number, xp: number) {
    return this.send('session-complete', {
      title: '✅ Session Complete!',
      body: `You studied for ${duration} minutes and earned ${xp} XP!`,
    });
  }

  async sendGoalProgress(goalName: string, progress: number) {
    return this.send('goal-progress', {
      title: progress >= 100 ? '🎉 Goal Achieved!' : '📈 Goal Progress',
      body: progress >= 100 
        ? `You've completed: ${goalName}!` 
        : `${goalName}: ${progress}% complete`,
      data: { url: '/dashboard' },
    });
  }

  // Schedule a notification for later
  async scheduleNotification(
    type: NotificationType, 
    options: NotificationOptions, 
    delayMs: number
  ): Promise<number> {
    const timeoutId = window.setTimeout(() => {
      this.send(type, options);
    }, delayMs);
    return timeoutId;
  }

  // Cancel a scheduled notification
  cancelScheduled(timeoutId: number) {
    window.clearTimeout(timeoutId);
  }

  // Request permission for periodic background sync (for reminders)
  async registerPeriodicSync(tag: string, minInterval: number) {
    if (!this.swRegistration) return false;

    try {
      const periodicSync = (this.swRegistration as any).periodicSync;
      if (periodicSync) {
        await periodicSync.register(tag, { minInterval });
        return true;
      }
    } catch (error) {
      console.error('Periodic sync not supported:', error);
    }
    return false;
  }
}

// Singleton instance
export const notificationService = new NotificationService();

// React hook for notifications
import { useState, useEffect, useCallback } from 'react';

export function useNotifications() {
  const [permission, setPermission] = useState<NotificationPermission>(
    notificationService.getPermission()
  );
  const [isSupported] = useState(notificationService.isSupported());

  useEffect(() => {
    setPermission(notificationService.getPermission());
  }, []);

  const requestPermission = useCallback(async () => {
    const result = await notificationService.requestPermission();
    setPermission(result);
    return result;
  }, []);

  const sendNotification = useCallback(
    async (type: NotificationType, options: NotificationOptions) => {
      return notificationService.send(type, options);
    },
    []
  );

  return {
    permission,
    isSupported,
    isGranted: permission === 'granted',
    isDenied: permission === 'denied',
    requestPermission,
    sendNotification,
    sendStudyReminder: notificationService.sendStudyReminder.bind(notificationService),
    sendStreakAlert: notificationService.sendStreakAlert.bind(notificationService),
    sendAchievementUnlocked: notificationService.sendAchievementUnlocked.bind(notificationService),
    sendDailyChallenge: notificationService.sendDailyChallenge.bind(notificationService),
    sendBreakTime: notificationService.sendBreakTime.bind(notificationService),
    sendSessionComplete: notificationService.sendSessionComplete.bind(notificationService),
    sendGoalProgress: notificationService.sendGoalProgress.bind(notificationService),
  };
}

