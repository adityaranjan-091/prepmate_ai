import React from 'react';
import {
  User,
  Briefcase,
  GraduationCap,
  Wrench,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import type { UserProfile } from '../../../shared/types/profile';

interface ProfileOverviewTabProps {
  profile: UserProfile;
  onEditBio: () => void;
  onOpenExperienceTab: () => void;
  onOpenEducationTab: () => void;
  onOpenSkillsTab: () => void;
  onAddExperience: () => void;
  onAddEducation: () => void;
  onLaunchMock: () => void;
}

export const ProfileOverviewTab: React.FC<ProfileOverviewTabProps> = ({
  profile,
  onEditBio,
  onOpenExperienceTab,
  onOpenEducationTab,
  onOpenSkillsTab,
  onAddExperience,
  onAddEducation,
  onLaunchMock,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-6">
        <div className="p-6 rounded-2xl bg-gray-900/70 border border-gray-800 space-y-3.5">
          <div className="flex items-center justify-between pb-3 border-b border-gray-800/80">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-blue-500/10 border border-blue-500/20 grid place-items-center text-blue-400">
                <User className="w-3.5 h-3.5" />
              </span>
              <span>About &amp; Career Summary</span>
            </h3>
            <button
              type="button"
              onClick={onEditBio}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 transition cursor-pointer"
            >
              Edit Bio
            </button>
          </div>
          <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
            {profile.bio ||
              'Add a personal summary highlighting your engineering passion, projects, and specialties.'}
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-gray-900/70 border border-gray-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-800/80">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 grid place-items-center text-emerald-400">
                <Briefcase className="w-3.5 h-3.5" />
              </span>
              <span>Recent Work Experience</span>
            </h3>
            <button
              type="button"
              onClick={onOpenExperienceTab}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 transition cursor-pointer"
            >
              View All ({profile.experience.length}) &rarr;
            </button>
          </div>

          {profile.experience.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-sm">
              <p>No experience added yet.</p>
              <button
                type="button"
                onClick={onAddExperience}
                className="mt-2 text-blue-400 text-xs font-semibold hover:underline cursor-pointer"
              >
                + Add your first role
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {profile.experience.slice(0, 2).map((exp) => (
                <div
                  key={exp.id}
                  className="p-4 rounded-xl bg-gray-800/40 border border-gray-800/90 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-semibold text-white">{exp.role}</h4>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {exp.company} {exp.location && `• ${exp.location}`}
                      </p>
                    </div>
                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-gray-900 text-gray-300 border border-gray-700/80 shrink-0 tabular-nums">
                      {exp.startDate} - {exp.isCurrent ? 'Present' : exp.endDate}
                    </span>
                  </div>
                  <p className="text-xs text-gray-300 leading-relaxed line-clamp-2">
                    {exp.description}
                  </p>
                  {exp.technologies && exp.technologies.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {exp.technologies.slice(0, 5).map((tech) => (
                        <span
                          key={tech}
                          className="px-2 py-0.5 text-[10px] font-medium rounded-md bg-blue-500/10 text-blue-300 border border-blue-500/20"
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

        <div className="p-6 rounded-2xl bg-gray-900/70 border border-gray-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-800/80">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/20 grid place-items-center text-purple-400">
                <GraduationCap className="w-3.5 h-3.5" />
              </span>
              <span>Academic Background</span>
            </h3>
            <button
              type="button"
              onClick={onOpenEducationTab}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 transition cursor-pointer"
            >
              View All ({profile.education.length}) &rarr;
            </button>
          </div>

          {profile.education.length === 0 ? (
            <div className="text-center py-6 text-gray-500 text-sm">
              <p>No education details listed.</p>
              <button
                type="button"
                onClick={onAddEducation}
                className="mt-2 text-blue-400 text-xs font-semibold hover:underline cursor-pointer"
              >
                + Add Education
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {profile.education.map((edu) => (
                <div
                  key={edu.id}
                  className="p-4 rounded-xl bg-gray-800/40 border border-gray-800/90 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-white">
                      {edu.degree} in {edu.fieldOfStudy}
                    </h4>
                    <p className="text-xs text-gray-400">{edu.institution}</p>
                    {edu.grade && (
                      <span className="inline-block text-[11px] text-purple-300 font-medium">
                        {edu.grade}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-gray-900 text-gray-300 border border-gray-700/80 shrink-0 tabular-nums">
                    {edu.startYear} - {edu.endYear}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-8">
        <div className="p-6 rounded-2xl bg-gray-900/70 border border-gray-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-800/80">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 grid place-items-center text-amber-400">
                <Wrench className="w-3.5 h-3.5" />
              </span>
              <span>Skills Snapshot</span>
            </h3>
            <button
              type="button"
              onClick={onOpenSkillsTab}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 transition cursor-pointer"
            >
              Manage
            </button>
          </div>

          <div className="space-y-4">
            {[
              { label: 'Languages', items: profile.skills.languages, badge: 'bg-gray-800/90 text-gray-200 border-gray-700/80' },
              { label: 'Frameworks & Libraries', items: profile.skills.frameworks, badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25' },
              { label: 'Core CS & Design', items: profile.skills.coreCS, badge: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/25' },
              { label: 'Databases & Tools', items: profile.skills.databasesAndTools, badge: 'bg-amber-500/10 text-amber-300 border-amber-500/25' },
            ].map((group) => (
              <div key={group.label}>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-2">
                  {group.label}
                </p>
                {group.items.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((s) => (
                      <span
                        key={s}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${group.badge}`}
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-gray-500 italic">None added yet</p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-900/30 to-indigo-900/20 border border-blue-500/30 space-y-3.5">
          <div className="flex items-center gap-2 text-blue-300 text-sm font-semibold">
            <Sparkles className="w-4 h-4 text-blue-400" />
            <span>AI Calibration Active</span>
          </div>
          <p className="text-xs text-gray-300 leading-relaxed">
            When you start an interview, Prepmate AI uses your target role (
            <strong className="text-white">{profile.targetRole || 'Software Engineer'}</strong>),
            level (<strong className="text-white">{profile.targetLevel}</strong>), and verified
            skill set to calibrate questions specifically for you.
          </p>
          <button
            type="button"
            onClick={onLaunchMock}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-blue-600/20"
          >
            <span>Launch Calibrated Mock</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>
    </div>
  );
};
