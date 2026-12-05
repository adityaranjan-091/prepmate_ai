import React, { useState } from 'react';
import { Code2, Layers, Award, Wrench, X, type LucideIcon } from 'lucide-react';
import type { SkillCategory } from '../../../shared/types/profile';

interface ProfileSkillsTabProps {
  skills: SkillCategory;
  onAddSkill: (category: keyof SkillCategory, skill: string) => void;
  onRemoveSkill: (category: keyof SkillCategory, skill: string) => void;
}

interface SkillCategoryConfig {
  key: keyof SkillCategory;
  title: string;
  placeholder: string;
  Icon: LucideIcon;
  iconClass: string;
  focusBorder: string;
  buttonClass: string;
  chipClass: string;
}

const SKILL_CATEGORIES: SkillCategoryConfig[] = [
  {
    key: 'languages',
    title: 'Programming Languages',
    placeholder: 'e.g. TypeScript, Rust, Go...',
    Icon: Code2,
    iconClass: 'text-blue-400',
    focusBorder: 'focus:border-blue-500',
    buttonClass: 'bg-blue-600 hover:bg-blue-500',
    chipClass: 'bg-blue-500/10 text-blue-300 border-blue-500/25',
  },
  {
    key: 'frameworks',
    title: 'Frameworks & Libraries',
    placeholder: 'e.g. React, Next.js, FastAPI...',
    Icon: Layers,
    iconClass: 'text-emerald-400',
    focusBorder: 'focus:border-emerald-500',
    buttonClass: 'bg-emerald-600 hover:bg-emerald-500',
    chipClass: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  },
  {
    key: 'coreCS',
    title: 'Core CS & Architecture',
    placeholder: 'e.g. Distributed Systems, Concurrency...',
    Icon: Award,
    iconClass: 'text-purple-400',
    focusBorder: 'focus:border-purple-500',
    buttonClass: 'bg-purple-600 hover:bg-purple-500',
    chipClass: 'bg-purple-500/10 text-purple-300 border-purple-500/25',
  },
  {
    key: 'databasesAndTools',
    title: 'Databases & Cloud Tools',
    placeholder: 'e.g. PostgreSQL, Redis, Docker, AWS...',
    Icon: Wrench,
    iconClass: 'text-amber-400',
    focusBorder: 'focus:border-amber-500',
    buttonClass: 'bg-amber-600 hover:bg-amber-500',
    chipClass: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  },
];

export const ProfileSkillsTab: React.FC<ProfileSkillsTabProps> = ({
  skills,
  onAddSkill,
  onRemoveSkill,
}) => {
  const [skillInputs, setSkillInputs] = useState<Record<keyof SkillCategory, string>>({
    languages: '',
    frameworks: '',
    coreCS: '',
    databasesAndTools: '',
  });

  const handleAdd = (cat: keyof SkillCategory) => {
    const val = skillInputs[cat];
    if (val && val.trim()) {
      onAddSkill(cat, val.trim());
      setSkillInputs((prev) => ({ ...prev, [cat]: '' }));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-white tracking-tight">
          Technical Skills &amp; Competencies
        </h2>
        <p className="text-xs text-gray-400 mt-0.5">
          Manage your engineering skill categories. Type a skill name and press Enter to add.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {SKILL_CATEGORIES.map((cat) => {
          const items = skills[cat.key] || [];
          const Icon = cat.Icon;
          return (
            <div
              key={cat.key}
              className="p-6 rounded-2xl bg-gray-900/80 border border-gray-800 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${cat.iconClass}`} />
                  <span>
                    {cat.title} ({items.length})
                  </span>
                </h3>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder={cat.placeholder}
                  value={skillInputs[cat.key]}
                  onChange={(e) =>
                    setSkillInputs((prev) => ({ ...prev, [cat.key]: e.target.value }))
                  }
                  onKeyDown={(e) => e.key === 'Enter' && handleAdd(cat.key)}
                  className={`flex-1 px-3.5 py-2 rounded-xl bg-gray-800/80 border border-gray-700 text-xs text-white placeholder-gray-500 focus:outline-none transition ${cat.focusBorder}`}
                />
                <button
                  type="button"
                  onClick={() => handleAdd(cat.key)}
                  className={`px-4 py-2 rounded-xl text-white text-xs font-semibold transition cursor-pointer shrink-0 ${cat.buttonClass}`}
                >
                  Add
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {items.map((skill) => (
                  <span
                    key={skill}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border ${cat.chipClass}`}
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveSkill(cat.key, skill)}
                      className="hover:text-red-400 transition cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
