import React from 'react';
import { GraduationCap, Plus, Edit3, Trash2 } from 'lucide-react';
import type { EducationItem } from '../../../shared/types/profile';

interface ProfileEducationTabProps {
  education: EducationItem[];
  onAdd: () => void;
  onEdit: (item: EducationItem) => void;
  onDelete: (id: string) => void;
}

export const ProfileEducationTab: React.FC<ProfileEducationTabProps> = ({
  education,
  onAdd,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">Academic Qualifications</h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Degrees, colleges, bootcamps, and relevant technical coursework.
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition cursor-pointer shadow-md shadow-blue-600/20 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Education</span>
        </button>
      </div>

      {education.length === 0 ? (
        <div className="p-14 text-center rounded-2xl bg-gray-900/50 border border-dashed border-gray-800 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-gray-800/80 border border-gray-700/60 flex items-center justify-center text-gray-500 mx-auto">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-white">No academic records yet</h3>
            <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
              Add your degree, university, or academic certifications to showcase your foundational
              knowledge.
            </p>
          </div>
          <button
            type="button"
            onClick={onAdd}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition cursor-pointer"
          >
            + Add Education
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {education.map((edu) => (
            <div
              key={edu.id}
              className="p-6 rounded-2xl bg-gray-900/80 border border-gray-800 hover:border-gray-700 transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <span className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 grid place-items-center text-purple-400">
                    <GraduationCap className="w-5 h-5" />
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit(edu)}
                      className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition cursor-pointer"
                      title="Edit"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete education at ${edu.institution}?`)) {
                          onDelete(edu.id);
                        }
                      }}
                      className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-bold text-white">
                    {edu.degree} in {edu.fieldOfStudy}
                  </h3>
                  <p className="text-sm text-purple-300 font-medium mt-0.5">{edu.institution}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400 tabular-nums">
                  <span>
                    {edu.startYear} - {edu.endYear}
                  </span>
                  {edu.grade && (
                    <>
                      <span>•</span>
                      <span className="text-emerald-400 font-semibold">{edu.grade}</span>
                    </>
                  )}
                </div>

                {edu.description && (
                  <p className="text-xs text-gray-300 leading-relaxed pt-1">{edu.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
