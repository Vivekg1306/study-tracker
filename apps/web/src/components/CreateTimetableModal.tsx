import { useState } from 'react';

interface CreateTimetableModalProps {
  skills: any[];
  onClose: () => void;
  onSubmit: (data: { skillId?: string; title?: string; timezone?: string }) => void;
  isLoading: boolean;
}

export default function CreateTimetableModal({
  skills,
  onClose,
  onSubmit,
  isLoading,
}: CreateTimetableModalProps) {
  const [title, setTitle] = useState('My Weekly Timetable');
  const [skillId, setSkillId] = useState('');

  const handleClose = () => {
    // Reset form data
    setTitle('My Weekly Timetable');
    setSkillId('');
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      title,
      skillId: skillId || undefined,
      timezone: 'Asia/Kolkata',
    });
    // Reset form after submission
    setTitle('My Weekly Timetable');
    setSkillId('');
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900">Create Timetable</h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
              Title
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input"
              required
            />
          </div>

          {skills.length > 0 && (
            <div>
              <label htmlFor="skill" className="block text-sm font-medium text-gray-700 mb-1">
                Link to Skill <span className="text-red-500">(Required for tracking)</span>
              </label>
              <select
                id="skill"
                value={skillId}
                onChange={(e) => setSkillId(e.target.value)}
                className="input"
              >
                <option value="">-- Select a skill --</option>
                {skills.map((skill) => (
                  <option key={skill.id} value={skill.id}>
                    {skill.title}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Link this timetable to a skill to enable session tracking
              </p>
            </div>
          )}

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="btn btn-secondary flex-1"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary flex-1"
              disabled={isLoading}
            >
              {isLoading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


