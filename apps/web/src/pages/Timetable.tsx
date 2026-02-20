import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, startOfWeek, addDays, addWeeks, subWeeks } from 'date-fns';
import { api } from '../lib/api';
import CreateTimetableModal from '../components/CreateTimetableModal';
import AddSlotModal from '../components/AddSlotModal';
import TimetableWeekGrid from '../components/TimetableWeekGrid';

export default function Timetable() {
  const [showCreateTimetable, setShowCreateTimetable] = useState(false);
  const [showAddSlot, setShowAddSlot] = useState(false);
  const [selectedTimetableId, setSelectedTimetableId] = useState<string | null>(null);
  const [currentWeekStart, setCurrentWeekStart] = useState(
    startOfWeek(new Date(), { weekStartsOn: 0 })
  );
  const queryClient = useQueryClient();

  const { data: timetables } = useQuery({
    queryKey: ['timetables'],
    queryFn: api.getTimetables,
  });

  const { data: skills } = useQuery({
    queryKey: ['skills'],
    queryFn: api.getSkills,
  });

  const { data: weekData } = useQuery({
    queryKey: ['timetable-week', selectedTimetableId, currentWeekStart],
    queryFn: () =>
      api.getTimetableWeek(
        selectedTimetableId!,
        format(currentWeekStart, 'yyyy-MM-dd')
      ),
    enabled: !!selectedTimetableId,
  });

  const createTimetableMutation = useMutation({
    mutationFn: api.createTimetable,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['timetables'] });
      setSelectedTimetableId(data.id);
      setShowCreateTimetable(false);
    },
  });

  // Auto-select first timetable
  useEffect(() => {
    if (timetables && timetables.length > 0 && !selectedTimetableId) {
      setSelectedTimetableId(timetables[0].id);
    }
  }, [timetables, selectedTimetableId]);

  const handlePrevWeek = () => {
    setCurrentWeekStart(subWeeks(currentWeekStart, 1));
  };

  const handleNextWeek = () => {
    setCurrentWeekStart(addWeeks(currentWeekStart, 1));
  };

  const handleThisWeek = () => {
    setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 0 }));
  };

  if (!timetables || timetables.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
              <span aria-hidden="true">⏰</span> Timetable
            </h1>
            <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 hidden sm:block">
              Plan your study schedule
            </p>
          </div>
        </div>

        <div className="card p-8 sm:p-12 text-center">
          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 rounded-full bg-surface-100 dark:bg-surface-800 flex items-center justify-center">
            <svg
              className="w-8 h-8 sm:w-10 sm:h-10 text-surface-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold text-surface-900 dark:text-white mb-2">
            No timetable yet
          </h2>
          <p className="text-sm text-surface-500 dark:text-surface-400 mb-6 max-w-sm mx-auto">
            Create a timetable to schedule your study sessions and stay organized
          </p>
          <button
            onClick={() => setShowCreateTimetable(true)}
            className="btn btn-primary"
          >
            Create Timetable
          </button>
        </div>

        {showCreateTimetable && (
          <CreateTimetableModal
            skills={skills || []}
            onClose={() => setShowCreateTimetable(false)}
            onSubmit={(data) => createTimetableMutation.mutate(data)}
            isLoading={createTimetableMutation.isPending}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
            <span aria-hidden="true">⏰</span> Timetable
          </h1>
          {weekData?.timetable && (
            <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
              {weekData.timetable.title}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {timetables.length > 1 && (
            <div className="w-full sm:w-auto">
              <label htmlFor="timetable-select" className="sr-only">Select timetable</label>
              <select
                id="timetable-select"
                value={selectedTimetableId || ''}
                onChange={(e) => setSelectedTimetableId(e.target.value)}
                className="input w-full sm:w-auto"
              >
                {timetables.map((tt: any) => (
                  <option key={tt.id} value={tt.id}>
                    {tt.title}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button
            onClick={() => setShowAddSlot(true)}
            className="btn btn-primary flex-1 sm:flex-none"
            aria-label="Add new time slot"
          >
            <svg className="w-5 h-5 sm:hidden lg:block" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Slot
          </button>
        </div>
      </div>

      {/* Week Navigation */}
      <nav className="card p-3 sm:p-4" aria-label="Week navigation">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <button 
            onClick={handlePrevWeek} 
            className="btn btn-secondary btn-sm order-2 sm:order-1"
            aria-label="Previous week"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span className="hidden sm:inline">Previous</span>
          </button>
          
          <div className="text-center order-1 sm:order-2">
            <div className="text-base sm:text-lg font-semibold text-surface-900 dark:text-white">
              {format(currentWeekStart, 'MMM d')} –{' '}
              {format(addDays(currentWeekStart, 6), 'MMM d, yyyy')}
            </div>
            <button
              onClick={handleThisWeek}
              className="text-xs sm:text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 mt-1 focus:outline-none focus:underline"
            >
              Go to this week
            </button>
          </div>
          
          <button 
            onClick={handleNextWeek} 
            className="btn btn-secondary btn-sm order-3"
            aria-label="Next week"
          >
            <span className="hidden sm:inline">Next</span>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </nav>

      {/* Timetable Grid */}
      {weekData && (
        <section aria-label="Weekly schedule">
          <TimetableWeekGrid
            weekStart={currentWeekStart}
            slots={weekData.slots || []}
            instances={weekData.instances || []}
            timetableId={selectedTimetableId!}
          />
        </section>
      )}

      {/* Modals */}
      {showAddSlot && selectedTimetableId && (
        <AddSlotModal
          timetableId={selectedTimetableId}
          skills={skills || []}
          onClose={() => setShowAddSlot(false)}
        />
      )}
    </div>
  );
}
