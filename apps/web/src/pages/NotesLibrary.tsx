import { useState } from 'react';
import NotesList from '../components/NotesList';
import NoteComposer from '../components/NoteComposer';
import NoteViewer from '../components/NoteViewer';

export default function NotesLibrary() {
  const [showComposer, setShowComposer] = useState(false);
  const [selectedNote, setSelectedNote] = useState<any>(null);
  const [viewingNote, setViewingNote] = useState<any>(null);

  const handleNoteClick = (note: any) => {
    setViewingNote(note);
  };

  const handleEdit = () => {
    setSelectedNote(viewingNote);
    setViewingNote(null);
    setShowComposer(true);
  };

  const handleCloseComposer = () => {
    setShowComposer(false);
    setSelectedNote(null);
  };

  const handleCloseViewer = () => {
    setViewingNote(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white flex items-center gap-2">
            <span aria-hidden="true">📝</span> My Notes
          </h1>
          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 hidden sm:block">
            All your study notes in one place
          </p>
        </div>
        <button
          onClick={() => setShowComposer(true)}
          className="btn btn-primary w-full sm:w-auto"
          aria-label="Create new note"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Note
        </button>
      </div>

      {/* Notes List */}
      <section aria-label="Notes library">
        <NotesList
          showSearch={true}
          showFilters={true}
          onNoteClick={handleNoteClick}
        />
      </section>

      {/* Modals */}
      {showComposer && (
        <NoteComposer
          existingNote={selectedNote}
          onClose={handleCloseComposer}
        />
      )}

      {viewingNote && (
        <NoteViewer
          noteId={viewingNote.id}
          onEdit={handleEdit}
          onClose={handleCloseViewer}
        />
      )}
    </div>
  );
}
