import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import { api } from '../lib/api';
import 'highlight.js/styles/github-dark.css';

interface NoteComposerProps {
  skillId?: string;
  topicId?: string;
  existingNote?: any;
  onClose: () => void;
  onSave?: (note: any) => void;
}

export default function NoteComposer({
  skillId,
  topicId,
  existingNote,
  onClose,
  onSave,
}: NoteComposerProps) {
  const [title, setTitle] = useState(existingNote?.title || '');
  const [body, setBody] = useState(existingNote?.body || '');
  const [tags, setTags] = useState<string[]>(existingNote?.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [isFavorite, setIsFavorite] = useState(existingNote?.is_favorite || false);
  const [showPreview, setShowPreview] = useState(false);
  
  const queryClient = useQueryClient();

  // Auto-save to localStorage
  useEffect(() => {
    const autoSaveKey = `note-draft-${existingNote?.id || 'new'}`;
    const timer = setTimeout(() => {
      if (title || body) {
        localStorage.setItem(autoSaveKey, JSON.stringify({ title, body, tags, isFavorite }));
      }
    }, 10000); // Save every 10 seconds

    return () => clearTimeout(timer);
  }, [title, body, tags, isFavorite, existingNote?.id]);

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (existingNote) {
        return api.updateNote(existingNote.id, data);
      } else {
        return api.createNote({ ...data, skillId, topicId });
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      if (skillId) queryClient.invalidateQueries({ queryKey: ['notes', skillId] });
      if (topicId) queryClient.invalidateQueries({ queryKey: ['notes', topicId] });
      
      // Clear localStorage draft
      const autoSaveKey = `note-draft-${existingNote?.id || 'new'}`;
      localStorage.removeItem(autoSaveKey);
      
      if (onSave) onSave(data);
      onClose();
    },
    onError: (error: any) => {
      alert(`Failed to save note: ${error.message}`);
    },
  });

  const handleSave = () => {
    if (!title && !body) {
      alert('Please add a title or content');
      return;
    }

    saveMutation.mutate({
      title,
      body,
      tags,
      is_favorite: isFavorite,
    });
  };

  const handleAddTag = () => {
    if (tagInput && !tags.includes(tagInput.toLowerCase())) {
      setTags([...tags, tagInput.toLowerCase()]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const insertMarkdown = (syntax: string, placeholder: string = '') => {
    const textarea = document.getElementById('note-body') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = body.substring(start, end) || placeholder;
    
    let newText = '';
    let cursorOffset = 0;

    switch (syntax) {
      case 'bold':
        newText = `**${selectedText}**`;
        cursorOffset = selectedText ? 2 + selectedText.length + 2 : 2;
        break;
      case 'italic':
        newText = `*${selectedText}*`;
        cursorOffset = selectedText ? 1 + selectedText.length + 1 : 1;
        break;
      case 'code':
        newText = `\`${selectedText}\``;
        cursorOffset = selectedText ? 1 + selectedText.length + 1 : 1;
        break;
      case 'codeblock':
        newText = `\n\`\`\`\n${selectedText}\n\`\`\`\n`;
        cursorOffset = 4;
        break;
      case 'h1':
        newText = `# ${selectedText}`;
        cursorOffset = 2;
        break;
      case 'h2':
        newText = `## ${selectedText}`;
        cursorOffset = 3;
        break;
      case 'link':
        newText = `[${selectedText || 'text'}](url)`;
        cursorOffset = selectedText ? selectedText.length + 3 : 1;
        break;
      case 'list':
        newText = `- ${selectedText}`;
        cursorOffset = 2;
        break;
    }

    const newBody = body.substring(0, start) + newText + body.substring(end);
    setBody(newBody);

    // Set cursor position
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + cursorOffset, start + cursorOffset);
    }, 0);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 z-[100] flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {existingNote ? '✏️ Edit Note' : '📝 New Note'}
          </h2>
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setIsFavorite(!isFavorite)}
              className={`text-2xl transition-transform hover:scale-110 ${
                isFavorite ? 'text-yellow-500' : 'text-gray-400 dark:text-gray-500'
              }`}
              title="Mark as favorite"
            >
              {isFavorite ? '⭐' : '☆'}
            </button>
            <button
              onClick={onClose}
              className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {/* Title */}
          <input
            type="text"
            placeholder="Note title (optional)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input text-lg font-semibold mb-4"
          />

          {/* Tags */}
          <div className="mb-4">
            <div className="flex flex-wrap gap-2 mb-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300"
                >
                  #{tag}
                  <button
                    onClick={() => handleRemoveTag(tag)}
                    className="ml-2 text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-200"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex space-x-2">
              <input
                type="text"
                placeholder="Add tag..."
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                className="input flex-1"
              />
              <button onClick={handleAddTag} className="btn btn-secondary">
                Add Tag
              </button>
            </div>
          </div>

          {/* Markdown Toolbar */}
          <div className="flex items-center space-x-2 mb-2 flex-wrap gap-2">
            <button
              onClick={() => insertMarkdown('bold', 'bold text')}
              className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600 font-bold"
              title="Bold"
            >
              B
            </button>
            <button
              onClick={() => insertMarkdown('italic', 'italic text')}
              className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600 italic"
              title="Italic"
            >
              I
            </button>
            <button
              onClick={() => insertMarkdown('code', 'code')}
              className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600 font-mono text-sm"
              title="Inline Code"
            >
              {'<>'}
            </button>
            <button
              onClick={() => insertMarkdown('codeblock', '// code here')}
              className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600 text-sm"
              title="Code Block"
            >
              {'{ }'}
            </button>
            <button
              onClick={() => insertMarkdown('h1', 'Heading 1')}
              className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600 font-bold"
              title="Heading 1"
            >
              H1
            </button>
            <button
              onClick={() => insertMarkdown('h2', 'Heading 2')}
              className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600 font-semibold"
              title="Heading 2"
            >
              H2
            </button>
            <button
              onClick={() => insertMarkdown('list', 'list item')}
              className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
              title="List"
            >
              •
            </button>
            <button
              onClick={() => insertMarkdown('link', 'link text')}
              className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
              title="Link"
            >
              🔗
            </button>
            <div className="flex-1"></div>
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="px-3 py-1 bg-primary-600 text-white rounded hover:bg-primary-700"
            >
              {showPreview ? '✏️ Edit' : '👁️ Preview'}
            </button>
          </div>

          {/* Editor/Preview */}
          <div className="border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden h-[300px]">
            {!showPreview ? (
              <textarea
                id="note-body"
                placeholder="Quick note — what did you learn? (Markdown supported)"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full h-full p-4 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-mono text-sm resize-none focus:outline-none border-0"
              />
            ) : (
              <div className="p-4 prose dark:prose-invert max-w-none bg-white dark:bg-gray-900 h-full overflow-y-auto">
                {body ? (
                  <ReactMarkdown
                    rehypePlugins={[rehypeSanitize, rehypeHighlight]}
                    remarkPlugins={[remarkGfm]}
                  >
                    {body}
                  </ReactMarkdown>
                ) : (
                  <p className="text-gray-500 dark:text-gray-400 italic">No content to preview</p>
                )}
              </div>
            )}
          </div>

          {/* Help Text */}
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            💡 Tip: Use markdown for formatting. Auto-saves every 10 seconds.
          </p>
        </div>

        {/* Footer */}
        <div className="flex space-x-3 p-6 pt-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex-shrink-0">
          <button onClick={onClose} className="btn btn-secondary flex-1">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saveMutation.isPending}
            className="btn btn-primary flex-1"
          >
            {saveMutation.isPending ? 'Saving...' : existingNote ? 'Update Note' : 'Save Note'}
          </button>
        </div>
      </div>
    </div>
  );
}

