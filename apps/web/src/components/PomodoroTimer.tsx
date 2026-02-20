import { useState, useEffect, useCallback, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

interface PomodoroTimerProps {
  skillId?: string;
  topicId?: string;
  onClose: () => void;
  onComplete?: (minutes: number) => void;
}

type TimerMode = 'focus' | 'shortBreak' | 'longBreak';

const TIMER_SETTINGS = {
  focus: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

// Ambient sounds configuration - all generated using Web Audio API
const AMBIENT_SOUNDS = [
  { id: 'none', name: 'None', icon: '🔇', type: 'none' },
  { id: 'rain', name: 'Gentle Rain', icon: '🌧️', type: 'rain' },
  { id: 'waves', name: 'Ocean Waves', icon: '🌊', type: 'waves' },
  { id: 'wind', name: 'Soft Wind', icon: '🍃', type: 'wind' },
  { id: 'stream', name: 'Forest Stream', icon: '🏞️', type: 'stream' },
  { id: 'fireplace', name: 'Cozy Fire', icon: '🔥', type: 'fireplace' },
  { id: 'binaural', name: 'Focus Waves', icon: '🧠', type: 'binaural' },
  { id: 'deepfocus', name: 'Deep Focus', icon: '🎯', type: 'deepfocus' },
  { id: 'brown', name: 'Brown Noise', icon: '🟤', type: 'brown' },
];

export default function PomodoroTimer({
  skillId,
  topicId,
  onClose,
  onComplete,
}: PomodoroTimerProps) {
  const [mode, setMode] = useState<TimerMode>('focus');
  const [timeLeft, setTimeLeft] = useState(TIMER_SETTINGS.focus);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [totalFocusTime, setTotalFocusTime] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedSound, setSelectedSound] = useState('none');
  const [volume, setVolume] = useState(50);
  const [showSettings, setShowSettings] = useState(false);
  const [customTimes, setCustomTimes] = useState({
    focus: 25,
    shortBreak: 5,
    longBreak: 15,
  });

  const queryClient = useQueryClient();

  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const noiseNodeRef = useRef<AudioBufferSourceNode | AudioWorkletNode | OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  // Create noise buffer for generated sounds
  const createNoiseBuffer = useCallback((type: string, context: AudioContext) => {
    const bufferSize = context.sampleRate * 4; // 4 seconds buffer for smoother loops
    const buffer = context.createBuffer(2, bufferSize, context.sampleRate); // Stereo
    const dataL = buffer.getChannelData(0);
    const dataR = buffer.getChannelData(1);
    
    if (type === 'brown') {
      // Brown noise - very soothing, like a waterfall
      let lastOutL = 0, lastOutR = 0;
      for (let i = 0; i < bufferSize; i++) {
        const whiteL = Math.random() * 2 - 1;
        const whiteR = Math.random() * 2 - 1;
        lastOutL = (lastOutL + (0.02 * whiteL)) / 1.02;
        lastOutR = (lastOutR + (0.02 * whiteR)) / 1.02;
        dataL[i] = lastOutL * 3.5;
        dataR[i] = lastOutR * 3.5;
      }
    } else if (type === 'rain') {
      // Rain sound - filtered noise with random droplet-like variations
      let lastOutL = 0, lastOutR = 0;
      for (let i = 0; i < bufferSize; i++) {
        const whiteL = Math.random() * 2 - 1;
        const whiteR = Math.random() * 2 - 1;
        // Brown noise base for rain body
        lastOutL = (lastOutL + (0.02 * whiteL)) / 1.02;
        lastOutR = (lastOutR + (0.02 * whiteR)) / 1.02;
        // Add occasional "droplet" sounds
        const droplet = Math.random() > 0.997 ? (Math.random() - 0.5) * 0.3 : 0;
        dataL[i] = lastOutL * 2.5 + droplet;
        dataR[i] = lastOutR * 2.5 + droplet * 0.7;
      }
    } else if (type === 'wind') {
      // Soft wind - slowly varying filtered noise
      let lastOutL = 0, lastOutR = 0;
      let modPhase = 0;
      for (let i = 0; i < bufferSize; i++) {
        modPhase += 0.00005;
        const mod = 0.5 + 0.5 * Math.sin(modPhase * Math.PI * 2);
        const whiteL = Math.random() * 2 - 1;
        const whiteR = Math.random() * 2 - 1;
        lastOutL = (lastOutL + (0.015 * whiteL * mod)) / 1.015;
        lastOutR = (lastOutR + (0.015 * whiteR * mod)) / 1.015;
        dataL[i] = lastOutL * 4;
        dataR[i] = lastOutR * 4;
      }
    } else if (type === 'stream') {
      // Forest stream - bubbling water effect
      let lastOutL = 0, lastOutR = 0;
      let bubblePhase = 0;
      for (let i = 0; i < bufferSize; i++) {
        bubblePhase += 0.0001;
        const bubble = Math.sin(bubblePhase * 50) * Math.sin(bubblePhase * 3) * 0.1;
        const whiteL = Math.random() * 2 - 1;
        const whiteR = Math.random() * 2 - 1;
        lastOutL = (lastOutL + (0.025 * whiteL)) / 1.025;
        lastOutR = (lastOutR + (0.025 * whiteR)) / 1.025;
        dataL[i] = lastOutL * 3 + bubble;
        dataR[i] = lastOutR * 3 + bubble * 0.8;
      }
    } else if (type === 'fireplace') {
      // Cozy fire - crackling sounds with warmth
      let lastOutL = 0, lastOutR = 0;
      for (let i = 0; i < bufferSize; i++) {
        const whiteL = Math.random() * 2 - 1;
        const whiteR = Math.random() * 2 - 1;
        lastOutL = (lastOutL + (0.03 * whiteL)) / 1.03;
        lastOutR = (lastOutR + (0.03 * whiteR)) / 1.03;
        // Add crackle sounds
        const crackle = Math.random() > 0.995 ? (Math.random() - 0.5) * 0.5 : 0;
        const pop = Math.random() > 0.9997 ? (Math.random() - 0.5) * 0.8 : 0;
        dataL[i] = lastOutL * 2 + crackle + pop;
        dataR[i] = lastOutR * 2 + crackle * 0.6 + pop * 0.8;
      }
    } else if (type === 'waves') {
      // Ocean waves - rhythmic swelling noise
      let lastOutL = 0, lastOutR = 0;
      for (let i = 0; i < bufferSize; i++) {
        const t = i / context.sampleRate;
        // Create wave rhythm (about 6-8 seconds per wave)
        const waveEnv = 0.3 + 0.7 * Math.pow(Math.sin(t * 0.4) * 0.5 + 0.5, 2);
        const whiteL = Math.random() * 2 - 1;
        const whiteR = Math.random() * 2 - 1;
        lastOutL = (lastOutL + (0.02 * whiteL)) / 1.02;
        lastOutR = (lastOutR + (0.02 * whiteR)) / 1.02;
        dataL[i] = lastOutL * 3 * waveEnv;
        dataR[i] = lastOutR * 3 * waveEnv;
      }
    }
    return buffer;
  }, []);

  // Store additional nodes for complex sounds
  const additionalNodesRef = useRef<AudioNode[]>([]);

  // Start audio
  const startAudio = useCallback(() => {
    const sound = AMBIENT_SOUNDS.find(s => s.id === selectedSound);
    if (!sound || sound.type === 'none') return;

    // Create AudioContext if needed
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const context = audioContextRef.current;

    // Resume context if suspended (needed for some browsers)
    if (context.state === 'suspended') {
      context.resume();
    }

    // Stop any existing audio
    if (noiseNodeRef.current) {
      try { (noiseNodeRef.current as any).stop?.(); } catch (e) {}
      noiseNodeRef.current.disconnect();
    }
    additionalNodesRef.current.forEach(node => {
      try { (node as any).stop?.(); } catch (e) {}
      node.disconnect();
    });
    additionalNodesRef.current = [];

    // Create gain node for volume control
    gainNodeRef.current = context.createGain();
    gainNodeRef.current.gain.value = volume / 100;
    gainNodeRef.current.connect(context.destination);

    const soundType = sound.type;

    if (soundType === 'binaural') {
      // Binaural beats - alpha waves (10Hz) for focus
      const osc1 = context.createOscillator();
      const osc2 = context.createOscillator();
      const gain1 = context.createGain();
      const gain2 = context.createGain();
      
      osc1.frequency.value = 200;
      osc2.frequency.value = 210; // 10Hz difference
      osc1.type = 'sine';
      osc2.type = 'sine';
      gain1.gain.value = 0.25;
      gain2.gain.value = 0.25;
      
      osc1.connect(gain1);
      osc2.connect(gain2);
      gain1.connect(gainNodeRef.current);
      gain2.connect(gainNodeRef.current);
      
      osc1.start();
      osc2.start();
      noiseNodeRef.current = osc1;
      additionalNodesRef.current.push(osc2, gain1, gain2);
    } else if (soundType === 'deepfocus') {
      // Deep focus - theta waves (6Hz) with gentle pad
      const osc1 = context.createOscillator();
      const osc2 = context.createOscillator();
      const osc3 = context.createOscillator(); // Low drone
      const gain1 = context.createGain();
      const gain2 = context.createGain();
      const gain3 = context.createGain();
      
      osc1.frequency.value = 150;
      osc2.frequency.value = 156; // 6Hz theta
      osc3.frequency.value = 60; // Sub bass
      osc1.type = 'sine';
      osc2.type = 'sine';
      osc3.type = 'sine';
      gain1.gain.value = 0.2;
      gain2.gain.value = 0.2;
      gain3.gain.value = 0.15;
      
      osc1.connect(gain1);
      osc2.connect(gain2);
      osc3.connect(gain3);
      gain1.connect(gainNodeRef.current);
      gain2.connect(gainNodeRef.current);
      gain3.connect(gainNodeRef.current);
      
      osc1.start();
      osc2.start();
      osc3.start();
      noiseNodeRef.current = osc1;
      additionalNodesRef.current.push(osc2, osc3, gain1, gain2, gain3);
    } else if (['rain', 'wind', 'stream', 'fireplace', 'waves', 'brown'].includes(soundType)) {
      // Nature sounds using noise buffers
      const buffer = createNoiseBuffer(soundType, context);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      
      // Add lowpass filter for warmth
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = soundType === 'fireplace' ? 2000 : 
                               soundType === 'wind' ? 800 : 
                               soundType === 'waves' ? 1500 : 2500;
      filter.Q.value = 0.5;
      
      source.connect(filter);
      filter.connect(gainNodeRef.current);
      source.start();
      noiseNodeRef.current = source;
      additionalNodesRef.current.push(filter);
    }

    setIsAudioPlaying(true);
  }, [selectedSound, volume, createNoiseBuffer]);

  // Stop audio
  const stopAudio = useCallback(() => {
    if (noiseNodeRef.current) {
      try { (noiseNodeRef.current as any).stop?.(); } catch (e) {}
      noiseNodeRef.current.disconnect();
      noiseNodeRef.current = null;
    }
    additionalNodesRef.current.forEach(node => {
      try { (node as any).stop?.(); } catch (e) {}
      node.disconnect();
    });
    additionalNodesRef.current = [];
    setIsAudioPlaying(false);
  }, []);

  // Update volume
  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = volume / 100;
    }
  }, [volume]);

  // Handle sound selection change
  useEffect(() => {
    if (isAudioPlaying) {
      stopAudio();
      if (selectedSound !== 'none') {
        startAudio();
      }
    }
  }, [selectedSound]);

  // Auto-start when timer starts
  useEffect(() => {
    if (isRunning && selectedSound !== 'none' && !isAudioPlaying) {
      startAudio();
    } else if (!isRunning && isAudioPlaying) {
      stopAudio();
    }
  }, [isRunning]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAudio();
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  // Manual play/pause toggle
  const handleManualPlay = useCallback(() => {
    if (isAudioPlaying) {
      stopAudio();
    } else {
      startAudio();
    }
  }, [isAudioPlaying, startAudio, stopAudio]);

  const createSessionMutation = useMutation({
    mutationFn: (data: any) => api.createSession(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['user-progress'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });

  // Timer logic
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
        if (mode === 'focus') {
          setTotalFocusTime((prev) => prev + 1);
        }
      }, 1000);
    } else if (timeLeft === 0) {
      handleTimerComplete();
    }

    return () => clearInterval(interval);
  }, [isRunning, timeLeft, mode]);

  // Play notification sound when timer completes
  const playNotification = useCallback(() => {
    const audio = new Audio('/sounds/notification.mp3');
    audio.volume = 0.5;
    audio.play().catch(() => {});
    
    // Browser notification
    if (Notification.permission === 'granted') {
      new Notification(mode === 'focus' ? '🎉 Focus session complete!' : '☕ Break is over!', {
        body: mode === 'focus' ? 'Time for a well-deserved break!' : 'Ready to focus again?',
        icon: '/favicon.ico',
      });
    }
  }, [mode]);

  const handleTimerComplete = useCallback(() => {
    playNotification();
    setIsRunning(false);

    if (mode === 'focus') {
      const newSessionCount = sessionsCompleted + 1;
      setSessionsCompleted(newSessionCount);

      // Log the session
      if (skillId) {
        createSessionMutation.mutate({
          skillId,
          topicId: topicId || null,
          date: new Date().toISOString().split('T')[0],
          duration_minutes: customTimes.focus,
          note: `Pomodoro session #${newSessionCount}`,
        });
      }

      // Switch to break
      if (newSessionCount % 4 === 0) {
        setMode('longBreak');
        setTimeLeft(customTimes.longBreak * 60);
      } else {
        setMode('shortBreak');
        setTimeLeft(customTimes.shortBreak * 60);
      }
    } else {
      // Switch back to focus
      setMode('focus');
      setTimeLeft(customTimes.focus * 60);
    }
  }, [mode, sessionsCompleted, skillId, topicId, customTimes, playNotification, createSessionMutation]);

  const toggleTimer = () => {
    if (!isRunning && Notification.permission === 'default') {
      Notification.requestPermission();
    }
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(TIMER_SETTINGS[mode]);
  };

  const switchMode = (newMode: TimerMode) => {
    setMode(newMode);
    setTimeLeft(customTimes[newMode] * 60);
    setIsRunning(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = ((TIMER_SETTINGS[mode] - timeLeft) / TIMER_SETTINGS[mode]) * 100;

  const handleFinish = () => {
    const totalMinutes = Math.round(totalFocusTime / 60);
    if (totalMinutes > 0 && skillId) {
      createSessionMutation.mutate({
        skillId,
        topicId: topicId || null,
        date: new Date().toISOString().split('T')[0],
        duration_minutes: totalMinutes,
        note: `Pomodoro: ${sessionsCompleted} sessions completed`,
      });
    }
    onComplete?.(totalMinutes);
    onClose();
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) {
          document.exitFullscreen();
          setIsFullscreen(false);
        } else {
          onClose();
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        toggleTimer();
      } else if (e.key === 'r') {
        resetTimer();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, onClose]);

  const containerClass = isFullscreen
    ? 'fixed inset-0 z-[200] bg-surface-950 flex items-center justify-center'
    : 'modal-overlay';

  const contentClass = isFullscreen
    ? 'w-full max-w-2xl p-8'
    : 'modal-content max-w-lg';

  return (
    <div className={containerClass} onClick={isFullscreen ? undefined : onClose}>
      <div className={contentClass} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
            <span className="text-2xl">🍅</span> Pomodoro Timer
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800"
              aria-label="Settings"
            >
              <svg className="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800"
              aria-label="Toggle fullscreen"
            >
              <svg className="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
              </svg>
            </button>
            {!isFullscreen && (
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800"
                aria-label="Close"
              >
                <svg className="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="flex gap-2 mb-8 p-1 bg-surface-100 dark:bg-surface-800 rounded-xl">
          {[
            { key: 'focus', label: 'Focus', time: customTimes.focus },
            { key: 'shortBreak', label: 'Short Break', time: customTimes.shortBreak },
            { key: 'longBreak', label: 'Long Break', time: customTimes.longBreak },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => switchMode(item.key as TimerMode)}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                mode === item.key
                  ? mode === 'focus'
                    ? 'bg-primary-600 text-white shadow-lg'
                    : 'bg-accent-emerald text-white shadow-lg'
                  : 'text-surface-600 dark:text-surface-400 hover:bg-surface-200 dark:hover:bg-surface-700'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Timer Display */}
        <div className="text-center mb-8">
          {/* Circular Progress */}
          <div className="relative w-64 h-64 mx-auto mb-6">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                className="text-surface-200 dark:text-surface-700"
              />
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeDasharray={`${2 * Math.PI * 45}`}
                strokeDashoffset={`${2 * Math.PI * 45 * (1 - progress / 100)}`}
                strokeLinecap="round"
                className={mode === 'focus' ? 'text-primary-500' : 'text-accent-emerald'}
                style={{ transition: 'stroke-dashoffset 0.5s ease' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-6xl font-bold ${isFullscreen ? 'text-white' : 'text-surface-900 dark:text-white'}`}>
                {formatTime(timeLeft)}
              </span>
              <span className={`text-sm mt-2 ${isFullscreen ? 'text-surface-400' : 'text-surface-500 dark:text-surface-400'}`}>
                {mode === 'focus' ? 'Stay focused!' : 'Take a break'}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={resetTimer}
              className="p-3 rounded-xl bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors"
              aria-label="Reset timer"
            >
              <svg className="w-6 h-6 text-surface-600 dark:text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
            <button
              onClick={toggleTimer}
              className={`p-5 rounded-2xl text-white shadow-lg transition-all hover:scale-105 ${
                mode === 'focus'
                  ? 'bg-gradient-to-br from-primary-500 to-primary-600'
                  : 'bg-gradient-to-br from-accent-emerald to-green-600'
              }`}
              aria-label={isRunning ? 'Pause' : 'Start'}
            >
              {isRunning ? (
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                </svg>
              ) : (
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>
            <button
              onClick={() => setTimeLeft((prev) => prev + 60)}
              className="p-3 rounded-xl bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors"
              aria-label="Add 1 minute"
            >
              <svg className="w-6 h-6 text-surface-600 dark:text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="text-center p-3 rounded-xl bg-surface-100 dark:bg-surface-800">
            <div className="text-2xl font-bold text-surface-900 dark:text-white">{sessionsCompleted}</div>
            <div className="text-xs text-surface-500 dark:text-surface-400">Sessions</div>
          </div>
          <div className="text-center p-3 rounded-xl bg-surface-100 dark:bg-surface-800">
            <div className="text-2xl font-bold text-primary-600 dark:text-primary-400">
              {Math.floor(totalFocusTime / 60)}
            </div>
            <div className="text-xs text-surface-500 dark:text-surface-400">Focus mins</div>
          </div>
          <div className="text-center p-3 rounded-xl bg-surface-100 dark:bg-surface-800">
            <div className="text-2xl font-bold text-accent-emerald">{4 - (sessionsCompleted % 4)}</div>
            <div className="text-xs text-surface-500 dark:text-surface-400">Until long break</div>
          </div>
        </div>

        {/* Ambient Sounds */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
            Ambient Sound
          </label>
          <div className="flex flex-wrap gap-2 mb-3">
            {AMBIENT_SOUNDS.map((sound) => (
              <button
                key={sound.id}
                onClick={() => setSelectedSound(sound.id)}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  selectedSound === sound.id
                    ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300 border border-primary-300 dark:border-primary-700'
                    : 'bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400 hover:bg-surface-200 dark:hover:bg-surface-700'
                }`}
              >
                {sound.icon} {sound.name}
              </button>
            ))}
          </div>
          
          {/* Audio Controls & Volume Slider */}
          {selectedSound !== 'none' && (
            <div className="mt-3 p-3 rounded-lg bg-surface-100 dark:bg-surface-800 space-y-3">
              {/* Play/Pause Button and Status */}
              <div className="flex items-center gap-3">
                <button
                  onClick={handleManualPlay}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    isAudioPlaying 
                      ? 'bg-primary-500 text-white shadow-lg' 
                      : 'bg-surface-200 dark:bg-surface-700 text-surface-600 dark:text-surface-300 hover:bg-surface-300 dark:hover:bg-surface-600'
                  }`}
                  title={isAudioPlaying ? 'Pause' : 'Play'}
                >
                  {isAudioPlaying ? (
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  )}
                </button>
                <div className="flex-1">
                  <span className="text-sm font-medium text-surface-700 dark:text-surface-300">
                    {AMBIENT_SOUNDS.find(s => s.id === selectedSound)?.name}
                  </span>
                  {isAudioPlaying && (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      Playing
                    </p>
                  )}
                  {!isAudioPlaying && (
                    <p className="text-xs text-surface-500 dark:text-surface-400">Click to preview</p>
                  )}
                </div>
              </div>
              
              {/* Volume Control */}
              <div className="flex items-center gap-3">
                <svg className="w-4 h-4 text-surface-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                </svg>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(e) => setVolume(parseInt(e.target.value))}
                  className="flex-1 h-2 bg-surface-300 dark:bg-surface-600 rounded-lg appearance-none cursor-pointer accent-primary-500"
                  aria-label="Volume"
                />
                <span className="text-sm text-surface-500 dark:text-surface-400 w-10 text-right">
                  {volume}%
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className="mb-6 p-4 rounded-xl bg-surface-100 dark:bg-surface-800 space-y-4">
            <h3 className="font-semibold text-surface-900 dark:text-white">Timer Settings</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-surface-500 dark:text-surface-400 mb-1">Focus (min)</label>
                <input
                  type="number"
                  value={customTimes.focus}
                  onChange={(e) => setCustomTimes({ ...customTimes, focus: parseInt(e.target.value) || 25 })}
                  className="input text-center"
                  min="1"
                  max="120"
                />
              </div>
              <div>
                <label className="block text-xs text-surface-500 dark:text-surface-400 mb-1">Short Break</label>
                <input
                  type="number"
                  value={customTimes.shortBreak}
                  onChange={(e) => setCustomTimes({ ...customTimes, shortBreak: parseInt(e.target.value) || 5 })}
                  className="input text-center"
                  min="1"
                  max="30"
                />
              </div>
              <div>
                <label className="block text-xs text-surface-500 dark:text-surface-400 mb-1">Long Break</label>
                <input
                  type="number"
                  value={customTimes.longBreak}
                  onChange={(e) => setCustomTimes({ ...customTimes, longBreak: parseInt(e.target.value) || 15 })}
                  className="input text-center"
                  min="1"
                  max="60"
                />
              </div>
            </div>
          </div>
        )}

        {/* Keyboard Shortcuts */}
        <div className="text-center text-xs text-surface-400 dark:text-surface-500 mb-4">
          <span className="mr-4"><kbd className="px-1.5 py-0.5 bg-surface-200 dark:bg-surface-700 rounded">Space</kbd> Play/Pause</span>
          <span className="mr-4"><kbd className="px-1.5 py-0.5 bg-surface-200 dark:bg-surface-700 rounded">R</kbd> Reset</span>
          <span><kbd className="px-1.5 py-0.5 bg-surface-200 dark:bg-surface-700 rounded">Esc</kbd> Close</span>
        </div>

        {/* Finish Button */}
        <button
          onClick={handleFinish}
          className="btn btn-secondary w-full"
        >
          Finish Session ({Math.floor(totalFocusTime / 60)} min logged)
        </button>
      </div>
    </div>
  );
}

