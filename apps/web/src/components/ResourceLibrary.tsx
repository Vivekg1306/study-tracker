import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface Resource {
  id: string;
  skillId?: string;
  title: string;
  url: string;
  type: 'video' | 'article' | 'course' | 'book' | 'documentation' | 'other';
  notes?: string;
  completed: boolean;
  rating?: number;
  createdAt: string;
}

interface ResourceLibraryProps {
  skillId?: string;
  compact?: boolean;
}

const RESOURCE_TYPES = [
  { id: 'video', label: 'Video', icon: '🎥', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  { id: 'article', label: 'Article', icon: '📰', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  { id: 'course', label: 'Course', icon: '🎓', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' },
  { id: 'book', label: 'Book', icon: '📚', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  { id: 'documentation', label: 'Docs', icon: '📖', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' },
  { id: 'other', label: 'Other', icon: '🔗', color: 'bg-surface-100 text-surface-700 dark:bg-surface-700 dark:text-surface-300' },
];

export default function ResourceLibrary({ skillId, compact = false }: ResourceLibraryProps) {
  const [showAddResource, setShowAddResource] = useState(false);
  const [filter, setFilter] = useState<string>('all');
  const [newResource, setNewResource] = useState({
    title: '',
    url: '',
    type: 'article' as Resource['type'],
    notes: '',
  });

  const queryClient = useQueryClient();

  // Get resources from localStorage
  const { data: resources = [], refetch } = useQuery({
    queryKey: ['resources', skillId],
    queryFn: () => {
      const saved = localStorage.getItem('study-resources');
      const allResources: Resource[] = saved ? JSON.parse(saved) : [];
      return skillId ? allResources.filter(r => r.skillId === skillId) : allResources;
    },
  });

  const saveResources = (newResources: Resource[]) => {
    const saved = localStorage.getItem('study-resources');
    let allResources: Resource[] = saved ? JSON.parse(saved) : [];
    
    if (skillId) {
      // Update only resources for this skill
      allResources = allResources.filter(r => r.skillId !== skillId);
      allResources = [...allResources, ...newResources.filter(r => r.skillId === skillId)];
    } else {
      allResources = newResources;
    }
    
    localStorage.setItem('study-resources', JSON.stringify(allResources));
    refetch();
  };

  const addResource = () => {
    if (!newResource.title || !newResource.url) return;

    const resource: Resource = {
      id: Date.now().toString(),
      skillId,
      title: newResource.title,
      url: newResource.url,
      type: newResource.type,
      notes: newResource.notes || undefined,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    const saved = localStorage.getItem('study-resources');
    const allResources: Resource[] = saved ? JSON.parse(saved) : [];
    localStorage.setItem('study-resources', JSON.stringify([...allResources, resource]));
    
    refetch();
    setShowAddResource(false);
    setNewResource({ title: '', url: '', type: 'article', notes: '' });
  };

  const toggleCompleted = (id: string) => {
    const saved = localStorage.getItem('study-resources');
    let allResources: Resource[] = saved ? JSON.parse(saved) : [];
    allResources = allResources.map(r => 
      r.id === id ? { ...r, completed: !r.completed } : r
    );
    localStorage.setItem('study-resources', JSON.stringify(allResources));
    refetch();
  };

  const deleteResource = (id: string) => {
    const saved = localStorage.getItem('study-resources');
    let allResources: Resource[] = saved ? JSON.parse(saved) : [];
    allResources = allResources.filter(r => r.id !== id);
    localStorage.setItem('study-resources', JSON.stringify(allResources));
    refetch();
  };

  const setRating = (id: string, rating: number) => {
    const saved = localStorage.getItem('study-resources');
    let allResources: Resource[] = saved ? JSON.parse(saved) : [];
    allResources = allResources.map(r => 
      r.id === id ? { ...r, rating } : r
    );
    localStorage.setItem('study-resources', JSON.stringify(allResources));
    refetch();
  };

  const filteredResources = resources.filter((r: Resource) => 
    filter === 'all' || r.type === filter
  );

  const getTypeInfo = (type: Resource['type']) => {
    return RESOURCE_TYPES.find(t => t.id === type) || RESOURCE_TYPES[5];
  };

  if (compact) {
    return (
      <div className="card p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-surface-900 dark:text-white flex items-center gap-2">
            <span className="text-lg">📚</span> Resources
          </h3>
          <button
            onClick={() => setShowAddResource(true)}
            className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>

        {resources.length === 0 ? (
          <p className="text-sm text-surface-500 dark:text-surface-400 text-center py-4">
            No resources added yet
          </p>
        ) : (
          <div className="space-y-2">
            {resources.slice(0, 3).map((resource: Resource) => (
              <a
                key={resource.id}
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
              >
                <span>{getTypeInfo(resource.type).icon}</span>
                <span className="text-sm text-surface-700 dark:text-surface-300 truncate flex-1">
                  {resource.title}
                </span>
                {resource.completed && <span className="text-xs">✅</span>}
              </a>
            ))}
            {resources.length > 3 && (
              <p className="text-xs text-center text-surface-500 dark:text-surface-400">
                +{resources.length - 3} more
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="card p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-surface-900 dark:text-white flex items-center gap-2">
            <span className="text-xl">📚</span> Resource Library
          </h2>
          <p className="text-sm text-surface-500 dark:text-surface-400">
            {resources.length} resources • {resources.filter((r: Resource) => r.completed).length} completed
          </p>
        </div>
        <button
          onClick={() => setShowAddResource(true)}
          className="btn btn-primary"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Resource
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
            filter === 'all'
              ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300'
              : 'bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400 hover:bg-surface-200 dark:hover:bg-surface-700'
          }`}
        >
          All ({resources.length})
        </button>
        {RESOURCE_TYPES.map((type) => {
          const count = resources.filter((r: Resource) => r.type === type.id).length;
          if (count === 0) return null;
          return (
            <button
              key={type.id}
              onClick={() => setFilter(type.id)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                filter === type.id
                  ? 'bg-primary-100 dark:bg-primary-900/50 text-primary-700 dark:text-primary-300'
                  : 'bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400 hover:bg-surface-200 dark:hover:bg-surface-700'
              }`}
            >
              {type.icon} {type.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Resources List */}
      {filteredResources.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-4xl mb-3">📚</div>
          <p className="text-surface-500 dark:text-surface-400 mb-4">
            No resources found. Add your first resource!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredResources.map((resource: Resource) => {
            const typeInfo = getTypeInfo(resource.type);
            return (
              <div
                key={resource.id}
                className={`p-4 rounded-xl border transition-all ${
                  resource.completed
                    ? 'bg-surface-50 dark:bg-surface-800/30 border-surface-200 dark:border-surface-700 opacity-75'
                    : 'bg-white dark:bg-surface-800 border-surface-200 dark:border-surface-700 hover:border-primary-300 dark:hover:border-primary-700'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleCompleted(resource.id)}
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${
                      resource.completed
                        ? 'bg-accent-emerald border-accent-emerald text-white'
                        : 'border-surface-300 dark:border-surface-600 hover:border-primary-500'
                    }`}
                    aria-label={resource.completed ? 'Mark as incomplete' : 'Mark as complete'}
                  >
                    {resource.completed && (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`font-medium hover:text-primary-600 dark:hover:text-primary-400 transition-colors ${
                            resource.completed
                              ? 'text-surface-500 dark:text-surface-400 line-through'
                              : 'text-surface-900 dark:text-white'
                          }`}
                        >
                          {resource.title}
                          <svg className="w-3.5 h-3.5 inline ml-1 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </a>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${typeInfo.color}`}>
                            {typeInfo.icon} {typeInfo.label}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => deleteResource(resource.id)}
                        className="p-1 rounded hover:bg-surface-100 dark:hover:bg-surface-700 text-surface-400 hover:text-red-500 transition-colors"
                        aria-label="Delete resource"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>

                    {resource.notes && (
                      <p className="text-sm text-surface-500 dark:text-surface-400 mt-2">
                        {resource.notes}
                      </p>
                    )}

                    {/* Rating */}
                    <div className="flex items-center gap-1 mt-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => setRating(resource.id, star)}
                          className="text-lg hover:scale-110 transition-transform"
                          aria-label={`Rate ${star} stars`}
                        >
                          {(resource.rating || 0) >= star ? '⭐' : '☆'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Resource Modal */}
      {showAddResource && (
        <div className="modal-overlay" onClick={() => setShowAddResource(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-surface-900 dark:text-white">Add Resource</h2>
              <button
                onClick={() => setShowAddResource(false)}
                className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800"
                aria-label="Close"
              >
                <svg className="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Resource Title *
                </label>
                <input
                  type="text"
                  value={newResource.title}
                  onChange={(e) => setNewResource({ ...newResource, title: e.target.value })}
                  placeholder="e.g., React Official Docs"
                  className="input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  URL *
                </label>
                <input
                  type="url"
                  value={newResource.url}
                  onChange={(e) => setNewResource({ ...newResource, url: e.target.value })}
                  placeholder="https://..."
                  className="input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {RESOURCE_TYPES.map((type) => (
                    <button
                      key={type.id}
                      onClick={() => setNewResource({ ...newResource, type: type.id as any })}
                      className={`p-2 rounded-lg border-2 text-center transition-all ${
                        newResource.type === type.id
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/30'
                          : 'border-surface-200 dark:border-surface-700 hover:border-surface-300 dark:hover:border-surface-600'
                      }`}
                    >
                      <span className="text-lg">{type.icon}</span>
                      <span className="block text-xs mt-1 text-surface-600 dark:text-surface-400">
                        {type.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                  Notes (optional)
                </label>
                <textarea
                  value={newResource.notes}
                  onChange={(e) => setNewResource({ ...newResource, notes: e.target.value })}
                  placeholder="Any notes about this resource..."
                  rows={2}
                  className="input"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAddResource(false)}
                className="btn btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={addResource}
                disabled={!newResource.title || !newResource.url}
                className="btn btn-primary flex-1"
              >
                Add Resource
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

