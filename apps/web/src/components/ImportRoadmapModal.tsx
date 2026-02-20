import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

interface ImportRoadmapModalProps {
  onClose: () => void;
}

export default function ImportRoadmapModal({ onClose }: ImportRoadmapModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const queryClient = useQueryClient();

  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return api.importRoadmap(formData);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      alert(
        `✅ Import successful!\n\n` +
        `📊 Stats:\n` +
        `- ${data.stats.skillsCreated} new skills created\n` +
        `- ${data.stats.roadmapsCreated} roadmaps created\n` +
        `- ${data.stats.topicsCreated} topics imported\n` +
        `- ${data.stats.subtopicsCreated} subtopics created\n\n` +
        (data.errors && data.errors.length > 0 
          ? `⚠️ ${data.errors.length} errors occurred (check console for details)`
          : '✨ No errors!')
      );
      if (data.errors && data.errors.length > 0) {
        console.error('Import errors:', data.errors);
      }
      onClose();
    },
    onError: (error: any) => {
      alert(`❌ Import failed: ${error.message || 'Unknown error'}`);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      const ext = droppedFile.name.toLowerCase();
      
      if (ext.endsWith('.xlsx') || ext.endsWith('.xls') || ext.endsWith('.csv')) {
        setFile(droppedFile);
      } else {
        alert('Please upload an Excel file (.xlsx, .xls, or .csv)');
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleImport = () => {
    if (!file) {
      alert('Please select a file first');
      return;
    }
    importMutation.mutate(file);
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await fetch('/api/imports/template', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      
      if (!response.ok) throw new Error('Failed to download template');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'roadmap-import-template.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Template download error:', error);
      alert('Failed to download template');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full mx-auto my-auto max-h-[90vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        {/* Fixed Header */}
        <div className="flex justify-between items-center p-6 pb-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            📤 Import Roadmap from Excel
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">

        {/* Instructions */}
        <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
          <h3 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">📋 How to Import:</h3>
          <ol className="list-decimal list-inside space-y-1 text-sm text-blue-800 dark:text-blue-300">
            <li>Download the template below (or use your own Excel file)</li>
            <li>Fill in your topics, skills, and roadmap details</li>
            <li>Upload the file using drag & drop or file selector</li>
            <li>Click "Import" and wait for processing</li>
          </ol>
        </div>

        {/* Download Template Button */}
        <button
          onClick={handleDownloadTemplate}
          className="btn btn-secondary w-full mb-4"
        >
          📥 Download Excel Template
        </button>

        {/* File Upload Area */}
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            isDragging
              ? 'border-primary-500 bg-primary-50 dark:bg-primary-950'
              : 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <div className="text-5xl mb-3">📄</div>
          {file ? (
            <div>
              <p className="font-medium text-gray-900 dark:text-white mb-1">{file.name}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {(file.size / 1024).toFixed(1)} KB
              </p>
              <button
                onClick={() => setFile(null)}
                className="text-sm text-red-600 dark:text-red-400 hover:underline mt-2"
              >
                Remove file
              </button>
            </div>
          ) : (
            <div>
              <p className="text-gray-700 dark:text-gray-300 mb-2">
                Drag & drop your Excel file here
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                or click to browse
              </p>
              <label className="btn btn-secondary cursor-pointer">
                Browse Files
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          )}
        </div>

        {/* Expected Format */}
        <div className="mt-4 p-3 bg-gray-100 dark:bg-gray-700 rounded-lg">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            📋 Expected Excel Columns:
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-400">
            <div>✓ Skill (required)</div>
            <div>✓ Topic (required)</div>
            <div>• Roadmap Title (optional)</div>
            <div>• Subtopic (optional)</div>
            <div>• Estimated Minutes (optional)</div>
            <div>• Order (optional)</div>
          </div>
        </div>

        {/* Progress Info */}
        {importMutation.isPending && (
          <div className="mt-4 text-center">
            <div className="animate-pulse text-sm text-gray-600 dark:text-gray-400">
              Processing your file... This may take a moment.
            </div>
          </div>
        )}
        </div>

        {/* Fixed Footer with Action Buttons */}
        <div className="flex space-x-3 p-6 pt-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex-shrink-0">
          <button onClick={onClose} className="btn btn-secondary flex-1">
            Cancel
          </button>
          <button
            onClick={handleImport}
            disabled={!file || importMutation.isPending}
            className="btn btn-primary flex-1"
          >
            {importMutation.isPending ? (
              <>
                <span className="animate-spin mr-2">⏳</span>
                Importing...
              </>
            ) : (
              <>
                <span className="mr-2">📤</span>
                Import Roadmap
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

