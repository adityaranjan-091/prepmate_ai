import React from 'react';
import { Briefcase, Plus, Edit3, Trash2 } from 'lucide-react';
import type { ExperienceItem } from '../../../shared/types/profile';

interface ProfileExperienceTabProps {
  experience: ExperienceItem[];
  onAdd: () => void;
  onEdit: (item: ExperienceItem) => void;
  onDelete: (id: string) => void;
}

export const ProfileExperienceTab: React.FC<ProfileExperienceTabProps> = ({
  experience,
  onAdd,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">Work Experience</h2>
          <p className="text-xs text-gray-400 mt-0.5">
            List internships, full-time roles, and technical project contributions.
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition cursor-pointer shadow-md shadow-blue-600/20 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Role</span>
        </button>
      </div>

      {experience.length === 0 ? (
        <div className="p-14 text-center rounded-2xl bg-gray-900/50 border border-dashed border-gray-800 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-gray-800/80 border border-gray-700/60 flex items-center justify-center text-gray-500 mx-auto">
            <Briefcase className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-white">No experience records</h3>
            <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
              Add your previous or current software engineering roles to help the AI interviewer
              conduct in-depth STAR behavioral and architectural deep dives.
            </p>
          </div>
          <button
            type="button"
            onClick={onAdd}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition cursor-pointer"
          >
            + Add Experience
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {experience.map((exp) => (
            <div
              key={exp.id}
              className="p-6 rounded-2xl bg-gray-900/80 border border-gray-800 hover:border-gray-700 transition space-y-3.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white">{exp.role}</h3>
                  <p className="text-sm text-blue-400 font-medium mt-0.5">
                    {exp.company}{' '}
                    {exp.location && <span className="text-gray-500">• {exp.location}</span>}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-medium px-3 py-1 rounded-lg bg-gray-800/90 text-gray-300 border border-gray-700/80 tabular-nums">
                    {exp.startDate} - {exp.isCurrent ? 'Present' : exp.endDate}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEdit(exp)}
                    className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition cursor-pointer"
                    title="Edit Role"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete experience at ${exp.company}?`)) {
                        onDelete(exp.id);
                      }
                    }}
                    className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                    title="Delete Role"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-xs md:text-sm text-gray-300 leading-relaxed whitespace-pre-line">
                {exp.description}
              </p>

              {exp.technologies && exp.technologies.length > 0 && (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {exp.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-0.5 text-xs font-medium rounded-md bg-blue-500/10 text-blue-300 border border-blue-500/20"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
