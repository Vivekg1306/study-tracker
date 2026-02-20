import { useState, useEffect, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

interface TimerState {
  skillId: string;
  topicId?: string;
  startTime: number;
}

export function useStudyTimer(skillId: string, topicId?: string) {
  const [isRunning, setIsRunning] = useState(false);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const queryClient = useQueryClient();

  const storageKey = `timer_${skillId}_${topicId || 'general'}`;

  // Load timer from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      try {
        const state: TimerState = JSON.parse(stored);
        setStartTime(state.startTime);
        setIsRunning(true);
      } catch (e) {
        console.error('Failed to load timer state:', e);
        localStorage.removeItem(storageKey);
      }
    }
  }, [storageKey]);

  // Update elapsed time every second
  useEffect(() => {
    if (!isRunning || !startTime) return;

    const interval = setInterval(() => {
      const now = Date.now();
      setElapsedSeconds(Math.floor((now - startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, startTime]);

  const saveSessionMutation = useMutation({
    mutationFn: api.createSession,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions', skillId] });
      queryClient.invalidateQueries({ queryKey: ['progress', skillId] });
      // Check for new achievements
      api.checkAchievements().catch(console.error);
    },
  });

  const startTimer = useCallback(() => {
    const now = Date.now();
    const state: TimerState = {
      skillId,
      topicId,
      startTime: now,
    };
    
    localStorage.setItem(storageKey, JSON.stringify(state));
    setStartTime(now);
    setIsRunning(true);
    setElapsedSeconds(0);
  }, [skillId, topicId, storageKey]);

  const stopTimer = useCallback(async (skipSave = false) => {
    if (!startTime) return;

    const durationMinutes = Math.floor((Date.now() - startTime) / 60000);

    // Only save if more than 1 minute has passed
    if (durationMinutes >= 1 && !skipSave) {
      try {
        await saveSessionMutation.mutateAsync({
          skillId,
          topicId: topicId || undefined,
          date: new Date().toISOString().split('T')[0],
          duration_minutes: durationMinutes,
          note: 'Auto-tracked session',
        });
        console.log('Session saved successfully:', durationMinutes, 'minutes');
      } catch (error) {
        console.error('Failed to save session:', error);
        alert('Failed to save session. Please try logging time manually.');
      }
    }

    // Clean up
    localStorage.removeItem(storageKey);
    setStartTime(null);
    setIsRunning(false);
    setElapsedSeconds(0);
  }, [startTime, skillId, topicId, storageKey, saveSessionMutation]);

  const pauseTimer = useCallback(() => {
    localStorage.removeItem(storageKey);
    setIsRunning(false);
  }, [storageKey]);

  const resumeTimer = useCallback(() => {
    if (startTime) {
      const state: TimerState = {
        skillId,
        topicId,
        startTime,
      };
      localStorage.setItem(storageKey, JSON.stringify(state));
      setIsRunning(true);
    }
  }, [skillId, topicId, startTime, storageKey]);

  const formatTime = useCallback(() => {
    const hours = Math.floor(elapsedSeconds / 3600);
    const minutes = Math.floor((elapsedSeconds % 3600) / 60);
    const seconds = elapsedSeconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, [elapsedSeconds]);

  return {
    isRunning,
    elapsedSeconds,
    elapsedMinutes: Math.floor(elapsedSeconds / 60),
    startTimer,
    stopTimer,
    pauseTimer,
    resumeTimer,
    formatTime,
  };
}

