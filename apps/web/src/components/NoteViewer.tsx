import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import { api } from '../lib/api';
import 'highlight.js/styles/github-dark.css';

interface NoteViewerProps {
  noteId: string;
  onEdit?: () => void;
  onClose?: () => void;
}

export default function NoteViewer({ noteId, onEdit, onClose }: NoteViewerProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  const [showSummary, setShowSummary] = useState(false);
  const queryClient = useQueryClient();

  const { data: note, isLoading } = useQuery({
    queryKey: ['note', noteId],
    queryFn: () => api.getNoteById(noteId),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteNote(noteId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      if (onClose) onClose();
    },
    onError: (error: any) => {
      alert(`Failed to delete note: ${error.message}`);
    },
  });

  const summarizeMutation = useMutation({
    mutationFn: () => api.summarizeNote(noteId),
    onSuccess: (data) => {
      setSummary(data);
      setShowSummary(true);
    },
    onError: (error: any) => {
      alert(`Failed to summarize: ${error.message}`);
    },
  });

  const generateFlashcardsMutation = useMutation({
    mutationFn: () => api.generateFlashcardsFromNote(noteId, 5),
    onSuccess: (data) => {
      alert(`Generated ${data.flashcards?.length || 0} flashcards! Check Flashcards page.`);
    },
    onError: (error: any) => {
      alert(`Failed to generate flashcards: ${error.message}`);
    },
  });

  const handleExport = async () => {
    try {
      const response = await api.exportNotes(note.skill_id, note.topic_id);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${note.title || 'note'}.md`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      alert(`Export failed: ${error.message}`);
    }
  };

  const handleDelete = () => {
    if (showDeleteConfirm) {
      deleteMutation.mutate();
    } else {
      setShowDeleteConfirm(true);
      setTimeout(() => setShowDeleteConfirm(false), 3000);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin text-4xl">⏳</div>
        <p className="text-gray-600 dark:text-gray-400 mt-2">Loading note...</p>
      </div>
    );
  }

  if (!note) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">❌</div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Note not found
        </h3>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-start p-6 pb-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
          <div className="flex-1">
            <div className="flex items-start space-x-2">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex-1">
                {note.title || 'Untitled Note'}
              </h1>
              {note.is_favorite && <span className="text-2xl">⭐</span>}
            </div>
            <div className="flex items-center space-x-3 mt-2 text-sm text-gray-600 dark:text-gray-400">
              <span>📅 Created: {formatDate(note.created_at)}</span>
              {note.updated_at !== note.created_at && (
                <span>✏️ Updated: {formatDate(note.updated_at)}</span>
              )}
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 ml-4"
            >
              ✕
            </button>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {/* Tags */}
          {note.tags && note.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {note.tags.map((tag: string) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full text-sm bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* AI Features */}
          {note.body && (
            <div className="flex flex-wrap gap-2 mb-6">
              <button
                onClick={() => summarizeMutation.mutate()}
                disabled={summarizeMutation.isPending}
                className="btn btn-secondary btn-sm"
              >
                {summarizeMutation.isPending ? '⏳ Summarizing...' : '🤖 AI Summarize'}
              </button>
              <button
                onClick={() => generateFlashcardsMutation.mutate()}
                disabled={generateFlashcardsMutation.isPending}
                className="btn btn-secondary btn-sm"
              >
                {generateFlashcardsMutation.isPending ? '⏳ Generating...' : '🗂️ Generate Flashcards'}
              </button>
            </div>
          )}

          {/* AI Summary Display */}
          {showSummary && summary && (
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
              <div className="flex justify-between items-start mb-3">
                <h3 className="font-semibold text-blue-900 dark:text-blue-100 flex items-center">
                  <span className="mr-2">🤖</span>
                  AI Summary
                </h3>
                <button
                  onClick={() => setShowSummary(false)}
                  className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200"
                >
                  ✕
                </button>
              </div>
              <p className="text-sm text-blue-900 dark:text-blue-100 mb-3">{summary.summary}</p>
              
              {summary.keyPoints && summary.keyPoints.length > 0 && (
                <div className="mb-3">
                  <h4 className="font-semibold text-sm text-blue-900 dark:text-blue-100 mb-1">Key Points:</h4>
                  <ul className="list-disc ml-5 text-sm text-blue-800 dark:text-blue-200 space-y-1">
                    {summary.keyPoints.map((point: string, i: number) => (
                      <li key={i}>{point}</li>
                    ))}
                  </ul>
                </div>
              )}

              {summary.concepts && summary.concepts.length > 0 && (
                <div>
                  <h4 className="font-semibold text-sm text-blue-900 dark:text-blue-100 mb-1">Important Concepts:</h4>
                  <div className="flex flex-wrap gap-2">
                    {summary.concepts.map((concept: string, i: number) => (
                      <span
                        key={i}
                        className="px-2 py-1 rounded text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200"
                      >
                        {concept}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Body */}
          {note.body ? (
            <div className="prose dark:prose-invert max-w-none">
              <ReactMarkdown
                rehypePlugins={[rehypeSanitize, rehypeHighlight]}
                remarkPlugins={[remarkGfm]}
              >
                {note.body}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400 italic text-center py-8">
              No content in this note
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap gap-2 p-6 pt-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex-shrink-0">
          {onEdit && (
            <button onClick={onEdit} className="btn btn-secondary">
              ✏️ Edit
            </button>
          )}
          <button onClick={handleExport} className="btn btn-secondary">
            📤 Export
          </button>
          <button
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className={`btn ${
              showDeleteConfirm
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'btn-secondary hover:bg-red-50 dark:hover:bg-red-900/20'
            }`}
          >
            {showDeleteConfirm
              ? '⚠️ Click again to confirm'
              : deleteMutation.isPending
              ? 'Deleting...'
              : '🗑️ Delete'}
          </button>
          {onClose && (
            <button onClick={onClose} className="btn btn-primary ml-auto">
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

