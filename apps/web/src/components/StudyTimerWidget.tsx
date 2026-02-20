import { useState } from 'react';
import { useStudyTimer } from '../hooks/useStudyTimer';

interface StudyTimerWidgetProps {
  skillId: string;
  skillTitle: string;
  topicId?: string;
  topicTitle?: string;
}

export default function StudyTimerWidget({
  skillId,
  skillTitle,
  topicId,
  topicTitle,
}: StudyTimerWidgetProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const { isRunning, formatTime, startTimer, stopTimer, pauseTimer, resumeTimer, elapsedMinutes } =
    useStudyTimer(skillId, topicId);

  const handleStop = () => {
    if (elapsedMinutes < 1) {
      // If less than 1 minute, just stop without saving
      stopTimer(true);
      setShowConfirm(false);
    } else {
      setShowConfirm(true);
    }
  };

  const confirmStop = () => {
    stopTimer();
    setShowConfirm(false);
  };

  const cancelStop = () => {
    setShowConfirm(false);
  };

  if (!isRunning && !showConfirm) {
    return (
      <button
        onClick={startTimer}
        className="fixed bottom-6 right-6 bg-primary-600 hover:bg-primary-700 text-white rounded-full p-4 shadow-lg hover:shadow-xl transition-all z-50 flex items-center space-x-2"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <span className="font-medium">Start Timer</span>
      </button>
    );
  }

  if (showConfirm) {
    return (
      <div className="fixed bottom-6 right-6 bg-white dark:bg-gray-800 rounded-lg shadow-2xl p-4 z-50 max-w-sm border border-gray-200 dark:border-gray-700">
        <div className="mb-3">
          <h3 className="font-bold text-gray-900 dark:text-white mb-1">Save Study Session?</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {elapsedMinutes} minute{elapsedMinutes !== 1 ? 's' : ''} will be logged for{' '}
            <span className="font-medium">{topicTitle || skillTitle}</span>
          </p>
        </div>
        <div className="flex space-x-2">
          <button onClick={cancelStop} className="btn btn-secondary flex-1 btn-sm">
            Cancel
          </button>
          <button onClick={() => stopTimer(true)} className="btn btn-secondary flex-1 btn-sm">
            Discard
          </button>
          <button onClick={confirmStop} className="btn btn-primary flex-1 btn-sm">
            Save
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 bg-gradient-to-br from-primary-600 to-purple-600 text-white rounded-lg shadow-2xl p-4 z-50 min-w-64">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <div className="text-xs opacity-80">Studying</div>
          <div className="font-bold truncate">{topicTitle || skillTitle}</div>
        </div>
        <button
          onClick={() => (isRunning ? pauseTimer() : resumeTimer())}
          className="ml-2 hover:bg-white hover:bg-opacity-20 rounded p-1 transition"
        >
          {isRunning ? (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>
      </div>

      <div className="text-3xl font-mono font-bold mb-3 text-center">{formatTime()}</div>

      <div className="flex space-x-2">
        <button
          onClick={handleStop}
          className="btn btn-secondary flex-1 btn-sm bg-white text-primary-700 hover:bg-gray-100"
        >
          Stop & Save
        </button>
      </div>

      {elapsedMinutes > 0 && (
        <div className="text-xs text-center mt-2 opacity-80">
          {elapsedMinutes} min • Auto-saving...
        </div>
      )}
    </div>
  );
}

