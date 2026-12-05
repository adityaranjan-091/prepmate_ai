import React from 'react';
import { X } from 'lucide-react';
import type { CandidateLevel } from '../../../shared/types/interview';
import type { EducationItem, ExperienceItem } from '../../../shared/types/profile';

export interface PersonalFormState {
  fullName: string;
  headline: string;
  bio: string;
  location: string;
  targetRole: string;
  targetCompany: string;
  targetLevel: CandidateLevel;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
}

interface PersonalModalProps {
  open: boolean;
  form: PersonalFormState;
  onChange: (form: PersonalFormState) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const PersonalDetailsModal: React.FC<PersonalModalProps> = ({
  open,
  form,
  onChange,
  onClose,
  onSubmit,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-gray-900 border border-gray-800 p-6 sm:p-7 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-800 pb-4">
          <h3 className="text-lg font-bold text-white tracking-tight">Edit Candidate Details</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => onChange({ ...form, fullName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
              Professional Headline
            </label>
            <input
              type="text"
              placeholder="e.g. Senior Backend Engineer | Distributed Systems"
              value={form.headline}
              onChange={(e) => onChange({ ...form, headline: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 transition"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Target Role
              </label>
              <input
                type="text"
                value={form.targetRole}
                onChange={(e) => onChange({ ...form, targetRole: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Target Candidate Level
              </label>
              <select
                value={form.targetLevel}
                onChange={(e) =>
                  onChange({ ...form, targetLevel: e.target.value as CandidateLevel })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 cursor-pointer transition"
              >
                <option value="entry">Junior / Entry Level</option>
                <option value="mid">Mid-Level SWE</option>
                <option value="senior">Senior SWE</option>
                <option value="staff_principal">Staff / Principal</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Target Companies
              </label>
              <input
                type="text"
                placeholder="e.g. Google, Meta, Stripe"
                value={form.targetCompany}
                onChange={(e) => onChange({ ...form, targetCompany: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Location
              </label>
              <input
                type="text"
                placeholder="e.g. San Francisco, CA / Bangalore"
                value={form.location}
                onChange={(e) => onChange({ ...form, location: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
              About &amp; Summary
            </label>
            <textarea
              rows={4}
              value={form.bio}
              onChange={(e) => onChange({ ...form, bio: e.target.value })}
              placeholder="Tell your engineering story, specializations, and what you build..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 transition leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                GitHub URL
              </label>
              <input
                type="url"
                value={form.githubUrl}
                onChange={(e) => onChange({ ...form, githubUrl: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                LinkedIn URL
              </label>
              <input
                type="url"
                value={form.linkedinUrl}
                onChange={(e) => onChange({ ...form, linkedinUrl: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 transition"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-sm font-medium text-gray-300 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition cursor-pointer shadow-lg shadow-blue-600/25"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface EducationModalProps {
  open: boolean;
  isEditing: boolean;
  form: Omit<EducationItem, 'id'>;
  onChange: (form: Omit<EducationItem, 'id'>) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const EducationModal: React.FC<EducationModalProps> = ({
  open,
  isEditing,
  form,
  onChange,
  onClose,
  onSubmit,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-lg rounded-3xl bg-gray-900 border border-gray-800 p-6 sm:p-7 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-800 pb-4">
          <h3 className="text-lg font-bold text-white tracking-tight">
            {isEditing ? 'Edit Education' : 'Add Education'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
              Institution / University
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Stanford University or IIT Delhi"
              value={form.institution}
              onChange={(e) => onChange({ ...form, institution: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-purple-500 transition"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Degree
              </label>
              <input
                type="text"
                required
                placeholder="e.g. B.Tech / B.S. / M.S."
                value={form.degree}
                onChange={(e) => onChange({ ...form, degree: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-purple-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Field of Study
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Computer Science"
                value={form.fieldOfStudy}
                onChange={(e) => onChange({ ...form, fieldOfStudy: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-purple-500 transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Start Year
              </label>
              <input
                type="text"
                placeholder="2020"
                value={form.startYear}
                onChange={(e) => onChange({ ...form, startYear: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-purple-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                End Year
              </label>
              <input
                type="text"
                placeholder="2024"
                value={form.endYear}
                onChange={(e) => onChange({ ...form, endYear: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-purple-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                GPA / Grade
              </label>
              <input
                type="text"
                placeholder="e.g. 3.9 GPA"
                value={form.grade}
                onChange={(e) => onChange({ ...form, grade: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-purple-500 transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
              Description / Coursework (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Honors in Algorithms and Distributed Systems..."
              value={form.description}
              onChange={(e) => onChange({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-purple-500 transition leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-sm font-medium text-gray-300 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-semibold text-white transition cursor-pointer"
            >
              {isEditing ? 'Update Education' : 'Save Education'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ExperienceModalProps {
  open: boolean;
  isEditing: boolean;
  form: Omit<ExperienceItem, 'id'>;
  techInput: string;
  onChange: (form: Omit<ExperienceItem, 'id'>) => void;
  onTechInputChange: (val: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const ExperienceModal: React.FC<ExperienceModalProps> = ({
  open,
  isEditing,
  form,
  techInput,
  onChange,
  onTechInputChange,
  onClose,
  onSubmit,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-gray-900 border border-gray-800 p-6 sm:p-7 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-800 pb-4">
          <h3 className="text-lg font-bold text-white tracking-tight">
            {isEditing ? 'Edit Work Experience' : 'Add Work Experience'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Company Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Uber or Stripe"
                value={form.company}
                onChange={(e) => onChange({ ...form, company: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Job Title / Role
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Software Engineer II"
                value={form.role}
                onChange={(e) => onChange({ ...form, role: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
              Location (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Remote / Bangalore / San Francisco"
              value={form.location}
              onChange={(e) => onChange({ ...form, location: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 transition"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                Start Date
              </label>
              <input
                type="text"
                placeholder="e.g. Jun 2022"
                value={form.startDate}
                onChange={(e) => onChange({ ...form, startDate: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
                End Date
              </label>
              <input
                type="text"
                disabled={form.isCurrent}
                placeholder="e.g. Present or Dec 2023"
                value={form.isCurrent ? 'Present' : form.endDate}
                onChange={(e) => onChange({ ...form, endDate: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 disabled:opacity-50 transition"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <input
              type="checkbox"
              id="isCurrent"
              checked={form.isCurrent}
              onChange={(e) => onChange({ ...form, isCurrent: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 bg-gray-800 border-gray-700 cursor-pointer"
            />
            <label htmlFor="isCurrent" className="text-xs text-gray-300 cursor-pointer">
              I currently work here
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
              Key Achievements &amp; Responsibilities
            </label>
            <textarea
              rows={4}
              required
              placeholder="Describe your technical contributions, system metrics (e.g. reduced latency by 30%), and technologies leveraged..."
              value={form.description}
              onChange={(e) => onChange({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 transition leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
              Technologies Used (Comma Separated)
            </label>
            <input
              type="text"
              placeholder="e.g. Go, Kafka, PostgreSQL, Docker"
              value={techInput}
              onChange={(e) => onTechInputChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-sm text-white focus:outline-none focus:border-blue-500 transition"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-sm font-medium text-gray-300 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition cursor-pointer"
            >
              {isEditing ? 'Update Role' : 'Save Role'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
