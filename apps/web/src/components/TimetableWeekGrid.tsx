import { useState } from 'react';
import { format, addDays } from 'date-fns';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import AddSlotModal from './AddSlotModal';

interface TimetableWeekGridProps {
  weekStart: Date;
  slots: any[];
  instances: any[];
  timetableId: string;
}

export default function TimetableWeekGrid({
  weekStart,
  slots,
  instances,
  timetableId,
}: TimetableWeekGridProps) {
  const [markingSlot, setMarkingSlot] = useState<any>(null);
  const [duration, setDuration] = useState('');
  const [note, setNote] = useState('');
  const [editingSlot, setEditingSlot] = useState<any>(null);
  const [deletingSlot, setDeletingSlot] = useState<any>(null);
  const queryClient = useQueryClient();

  const markDoneMutation = useMutation({
    mutationFn: (data: any) =>
      api.markSlotDone(timetableId, data.slotId, {
        date: data.date,
        duration_minutes: data.duration,
        note: data.note,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timetable-week', timetableId] });
      setMarkingSlot(null);
      setDuration('');
      setNote('');
    },
  });

  const deleteSlotMutation = useMutation({
    mutationFn: (slotId: string) => api.deleteSlot(timetableId, slotId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timetable-week', timetableId] });
      setDeletingSlot(null);
    },
  });

  const handleMarkDone = (slot: any, date: string) => {
    setMarkingSlot({ slot, date });
    setDuration(String(slot.default_duration_minutes || 60));
  };

  const submitMarkDone = (e: React.FormEvent) => {
    e.preventDefault();
    markDoneMutation.mutate({
      slotId: markingSlot.slot.id,
      date: markingSlot.date,
      duration: parseInt(duration),
      note,
    });
  };

  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Group slots by weekday
  const slotsByDay: { [key: number]: any[] } = {};
  slots.forEach((slot) => {
    if (!slotsByDay[slot.weekday]) {
      slotsByDay[slot.weekday] = [];
    }
    slotsByDay[slot.weekday].push(slot);
  });

  // Sort slots by time within each day
  Object.keys(slotsByDay).forEach((day) => {
    slotsByDay[Number(day)].sort((a, b) =>
      a.start_time.localeCompare(b.start_time)
    );
  });

  const getInstanceStatus = (slotId: string, date: string) => {
    const instance = instances.find(
      (i) => i.slot_id === slotId && i.date === date
    );
    return instance?.status || 'pending';
  };

  return (
    <div>
      {/* Desktop Grid View */}
      <div className="card p-4 sm:p-6 hidden md:block overflow-x-auto">
        <div className="grid grid-cols-7 gap-3 min-w-[700px]">
          {Array.from({ length: 7 }).map((_, dayIndex) => {
            const date = addDays(weekStart, dayIndex);
            const dateStr = format(date, 'yyyy-MM-dd');
            const daySlots = slotsByDay[dayIndex] || [];
            const isToday = format(new Date(), 'yyyy-MM-dd') === dateStr;

            return (
              <div key={dayIndex} className="min-h-[200px]">
                <div className={`text-center mb-3 pb-2 border-b ${isToday ? 'border-primary-300 dark:border-primary-700' : 'border-surface-200 dark:border-surface-700'}`}>
                  <div className={`text-sm font-semibold ${isToday ? 'text-primary-600 dark:text-primary-400' : 'text-surface-900 dark:text-white'}`}>
                    {WEEKDAYS[dayIndex]}
                  </div>
                  <div className={`text-xs ${isToday ? 'text-primary-500 dark:text-primary-400' : 'text-surface-500 dark:text-surface-400'}`}>
                    {format(date, 'MMM d')}
                  </div>
                </div>

                <div className="space-y-2">
                  {daySlots.map((slot) => {
                    const status = getInstanceStatus(slot.id, dateStr);
                    const isPast = new Date(dateStr) < new Date(new Date().toDateString());

                    return (
                      <div
                        key={slot.id}
                        className={`p-2.5 rounded-xl text-xs border transition-all hover:shadow-md group ${
                          status === 'done'
                            ? 'bg-accent-emerald/10 dark:bg-accent-emerald/20 border-accent-emerald/30'
                            : isPast
                            ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800/50'
                            : 'bg-primary-50 dark:bg-primary-950/30 border-primary-200 dark:border-primary-800/50'
                        }`}
                      >
                        {/* Slot Actions */}
                        <div className="flex justify-between items-start mb-1">
                          <div className="font-semibold text-surface-900 dark:text-white">
                            {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                          </div>
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => setEditingSlot(slot)}
                              className="p-1 rounded hover:bg-surface-200 dark:hover:bg-surface-700"
                              aria-label="Edit slot"
                              title="Edit"
                            >
                              <svg className="w-3.5 h-3.5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => setDeletingSlot(slot)}
                              className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30"
                              aria-label="Delete slot"
                              title="Delete"
                            >
                              <svg className="w-3.5 h-3.5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>

                        {slot.label && (
                          <div className="text-surface-600 dark:text-surface-400 mb-1.5 truncate">{slot.label}</div>
                        )}
                        
                        {status === 'done' ? (
                          <div className="text-accent-emerald font-medium flex items-center gap-1">
                            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            Done
                          </div>
                        ) : (
                          <button
                            onClick={() => handleMarkDone(slot, dateStr)}
                            className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-medium text-xs flex items-center gap-1"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            Mark Done
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {daySlots.length === 0 && (
                    <div className="text-center text-surface-400 dark:text-surface-500 text-xs py-8">
                      No slots
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-4">
        {Array.from({ length: 7 }).map((_, dayIndex) => {
          const date = addDays(weekStart, dayIndex);
          const dateStr = format(date, 'yyyy-MM-dd');
          const daySlots = slotsByDay[dayIndex] || [];
          const isToday = format(new Date(), 'yyyy-MM-dd') === dateStr;

          if (daySlots.length === 0) return null;

          return (
            <div key={dayIndex} className="card p-4">
              <div className={`flex items-center gap-2 mb-3 pb-2 border-b ${isToday ? 'border-primary-300 dark:border-primary-700' : 'border-surface-200 dark:border-surface-700'}`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isToday ? 'bg-primary-100 dark:bg-primary-900/50' : 'bg-surface-100 dark:bg-surface-800'}`}>
                  <span className={`text-sm font-bold ${isToday ? 'text-primary-600 dark:text-primary-400' : 'text-surface-600 dark:text-surface-400'}`}>
                    {format(date, 'd')}
                  </span>
                </div>
                <div>
                  <div className={`font-semibold ${isToday ? 'text-primary-600 dark:text-primary-400' : 'text-surface-900 dark:text-white'}`}>
                    {WEEKDAYS[dayIndex]}
                  </div>
                  <div className="text-xs text-surface-500 dark:text-surface-400">
                    {format(date, 'MMMM d, yyyy')}
                  </div>
                </div>
                {isToday && (
                  <span className="ml-auto badge badge-primary text-[10px]">Today</span>
                )}
              </div>

              <div className="space-y-2">
                {daySlots.map((slot) => {
                  const status = getInstanceStatus(slot.id, dateStr);
                  const isPast = new Date(dateStr) < new Date(new Date().toDateString());

                  return (
                    <div
                      key={slot.id}
                      className={`p-3 rounded-xl border ${
                        status === 'done'
                          ? 'bg-accent-emerald/10 dark:bg-accent-emerald/20 border-accent-emerald/30'
                          : isPast
                          ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800/50'
                          : 'bg-primary-50 dark:bg-primary-950/30 border-primary-200 dark:border-primary-800/50'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-semibold text-surface-900 dark:text-white">
                            {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                          </div>
                          {slot.label && (
                            <div className="text-sm text-surface-600 dark:text-surface-400 mt-0.5">{slot.label}</div>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setEditingSlot(slot)}
                            className="p-2 rounded-lg hover:bg-surface-200 dark:hover:bg-surface-700"
                            aria-label="Edit slot"
                          >
                            <svg className="w-4 h-4 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => setDeletingSlot(slot)}
                            className="p-2 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30"
                            aria-label="Delete slot"
                          >
                            <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      <div className="mt-3">
                        {status === 'done' ? (
                          <div className="text-accent-emerald font-medium flex items-center gap-1 text-sm">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            Completed
                          </div>
                        ) : (
                          <button
                            onClick={() => handleMarkDone(slot, dateStr)}
                            className="btn btn-primary btn-sm w-full"
                          >
                            Mark as Done
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Mark Done Modal */}
      {markingSlot && (
        <div 
          className="modal-overlay" 
          onClick={() => setMarkingSlot(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="mark-done-title"
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 id="mark-done-title" className="text-xl font-bold text-surface-900 dark:text-white">Mark Slot Done</h2>
              <button
                onClick={() => setMarkingSlot(null)}
                className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800"
                aria-label="Close modal"
              >
                <svg className="w-5 h-5 text-surface-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mb-4 p-3 rounded-xl bg-primary-50 dark:bg-primary-950/30 border border-primary-200 dark:border-primary-800/50">
              <p className="font-medium text-primary-900 dark:text-primary-100">
                {markingSlot.slot.label || 'Study Slot'}
              </p>
              <p className="text-sm text-primary-700 dark:text-primary-300 mt-1">
                {format(new Date(markingSlot.date), 'EEEE, MMMM d, yyyy')} • {markingSlot.slot.start_time.slice(0, 5)} - {markingSlot.slot.end_time.slice(0, 5)}
              </p>
            </div>

            <form onSubmit={submitMarkDone} className="space-y-4">
              <div>
                <label htmlFor="duration" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Actual Duration (minutes) <span className="text-red-500">*</span>
                </label>
                <input
                  id="duration"
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="input"
                  min="1"
                  max="1440"
                  required
                />
              </div>

              <div>
                <label htmlFor="note" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Note (Optional)
                </label>
                <textarea
                  id="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="input resize-none"
                  rows={2}
                  placeholder="What did you study?"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setMarkingSlot(null)}
                  className="btn btn-secondary flex-1"
                  disabled={markDoneMutation.isPending}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary flex-1"
                  disabled={markDoneMutation.isPending}
                  aria-busy={markDoneMutation.isPending}
                >
                  {markDoneMutation.isPending ? 'Marking...' : 'Mark Done'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Slot Modal */}
      {editingSlot && (
        <AddSlotModal
          timetableId={timetableId}
          skills={[]}
          onClose={() => setEditingSlot(null)}
          editingSlot={editingSlot}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingSlot && (
        <div 
          className="modal-overlay" 
          onClick={() => setDeletingSlot(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
        >
          <div className="modal-content max-w-sm" onClick={(e) => e.stopPropagation()}>
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <h2 id="delete-confirm-title" className="text-lg font-bold text-surface-900 dark:text-white mb-2">Delete Time Slot?</h2>
              <p className="text-sm text-surface-500 dark:text-surface-400 mb-6">
                Are you sure you want to delete the slot at{' '}
                <span className="font-medium text-surface-700 dark:text-surface-300">
                  {deletingSlot.start_time.slice(0, 5)} - {deletingSlot.end_time.slice(0, 5)}
                </span>
                ? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeletingSlot(null)}
                  className="btn btn-secondary flex-1"
                  disabled={deleteSlotMutation.isPending}
                >
                  Cancel
                </button>
                <button
                  onClick={() => deleteSlotMutation.mutate(deletingSlot.id)}
                  className="btn btn-danger flex-1"
                  disabled={deleteSlotMutation.isPending}
                  aria-busy={deleteSlotMutation.isPending}
                >
                  {deleteSlotMutation.isPending ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
