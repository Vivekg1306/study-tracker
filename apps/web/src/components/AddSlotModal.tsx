import { useState, useEffect } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

interface AddSlotModalProps {
  timetableId: string;
  skills: any[];
  onClose: () => void;
  editingSlot?: any; // For edit mode
}

const WEEKDAYS = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

const REPEAT_OPTIONS = [
  { value: 1, label: 'This week only' },
  { value: 2, label: '2 weeks' },
  { value: 4, label: '4 weeks' },
  { value: 8, label: '8 weeks' },
  { value: 12, label: '12 weeks' },
  { value: 0, label: 'Forever (recurring)' },
];

export default function AddSlotModal({
  timetableId,
  skills,
  onClose,
  editingSlot,
}: AddSlotModalProps) {
  const [weekday, setWeekday] = useState(editingSlot?.weekday?.toString() || '1');
  const [startTime, setStartTime] = useState(editingSlot?.start_time || '19:00');
  const [endTime, setEndTime] = useState(editingSlot?.end_time || '20:00');
  const [label, setLabel] = useState(editingSlot?.label || '');
  const [skillId, setSkillId] = useState('');
  const [topicId, setTopicId] = useState(editingSlot?.topic_id || '');
  const [repeatWeeks, setRepeatWeeks] = useState('0'); // 0 means forever
  const queryClient = useQueryClient();

  const isEditMode = !!editingSlot;

  const { data: topics } = useQuery({
    queryKey: ['topics', skillId],
    queryFn: () => api.getSkillTopics(skillId),
    enabled: !!skillId,
  });

  const createSlotMutation = useMutation({
    mutationFn: (data: any) => api.createSlot(timetableId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timetable-week', timetableId] });
      onClose();
    },
  });

  const updateSlotMutation = useMutation({
    mutationFn: (data: any) => api.updateSlot(timetableId, editingSlot?.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timetable-week', timetableId] });
      onClose();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Calculate duration
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);
    const durationMinutes = (endHour * 60 + endMin) - (startHour * 60 + startMin);

    const slotData = {
      weekday: parseInt(weekday),
      start_time: startTime,
      end_time: endTime,
      default_duration_minutes: durationMinutes,
      label: label || undefined,
      topicId: topicId || null,
      repeat_weeks: parseInt(repeatWeeks),
    };

    if (isEditMode) {
      updateSlotMutation.mutate(slotData);
    } else {
      createSlotMutation.mutate(slotData);
    }
  };

  const isPending = createSlotMutation.isPending || updateSlotMutation.isPending;

  return (
    <div 
      className="modal-overlay" 
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="slot-modal-title"
    >
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 id="slot-modal-title" className="text-xl font-bold text-surface-900 dark:text-white">
            {isEditMode ? 'Edit Time Slot' : 'Add Time Slot'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
            aria-label="Close modal"
          >
            <svg className="w-5 h-5 text-surface-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Day of Week */}
          <div>
            <label htmlFor="weekday" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              Day of Week <span className="text-red-500">*</span>
            </label>
            <select
              id="weekday"
              value={weekday}
              onChange={(e) => setWeekday(e.target.value)}
              className="input"
              required
            >
              {WEEKDAYS.map((day) => (
                <option key={day.value} value={day.value}>
                  {day.label}
                </option>
              ))}
            </select>
          </div>

          {/* Time Range */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="startTime" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                Start Time <span className="text-red-500">*</span>
              </label>
              <input
                id="startTime"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="input"
                required
              />
            </div>

            <div>
              <label htmlFor="endTime" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                End Time <span className="text-red-500">*</span>
              </label>
              <input
                id="endTime"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="input"
                required
              />
            </div>
          </div>

          {/* Repeat Duration */}
          {!isEditMode && (
            <div>
              <label htmlFor="repeatWeeks" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                Repeat for
              </label>
              <select
                id="repeatWeeks"
                value={repeatWeeks}
                onChange={(e) => setRepeatWeeks(e.target.value)}
                className="input"
              >
                {REPEAT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-surface-500 dark:text-surface-400 mt-1">
                Choose how long this slot should repeat in your schedule
              </p>
            </div>
          )}

          {/* Label */}
          <div>
            <label htmlFor="label" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
              Label (Optional)
            </label>
            <input
              id="label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="input"
              placeholder="e.g., Morning Study, Deep Work"
            />
          </div>

          {/* Skill Selection */}
          {skills.length > 0 && (
            <div>
              <label htmlFor="skill" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                Link to Skill (Optional)
              </label>
              <select
                id="skill"
                value={skillId}
                onChange={(e) => {
                  setSkillId(e.target.value);
                  setTopicId('');
                }}
                className="input"
              >
                <option value="">-- No skill --</option>
                {skills.map((skill: any) => (
                  <option key={skill.id} value={skill.id}>
                    {skill.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Topic Selection */}
          {skillId && topics && topics.length > 0 && (
            <div>
              <label htmlFor="topic" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                Topic (Optional)
              </label>
              <select
                id="topic"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="input"
              >
                <option value="">-- No topic --</option>
                {topics.map((topic: any) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary flex-1"
              disabled={isPending}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary flex-1"
              disabled={isPending}
              aria-busy={isPending}
            >
              {isPending ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {isEditMode ? 'Updating...' : 'Adding...'}
                </>
              ) : (
                isEditMode ? 'Update Slot' : 'Add Slot'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
