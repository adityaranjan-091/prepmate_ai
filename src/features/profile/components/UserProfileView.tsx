import React, { useMemo, useState } from 'react';
import {
  User,
  GraduationCap,
  Briefcase,
  Wrench,
  FileText,
  Share2,
} from 'lucide-react';
import { useProfileStore } from '../store/profileStore';
import { useSessionStore } from '../../interview/store/sessionStore';
import { useAuthStore } from '../../auth/store/authStore';
import type { EducationItem, ExperienceItem } from '../../../shared/types/profile';
import { ProfileHeader } from './ProfileHeader';
import { ProfileOverviewTab } from './ProfileOverviewTab';
import { ProfileExperienceTab } from './ProfileExperienceTab';
import { ProfileEducationTab } from './ProfileEducationTab';
import { ProfileSkillsTab } from './ProfileSkillsTab';
import {
  EducationModal,
  ExperienceModal,
  PersonalDetailsModal,
  type PersonalFormState,
} from './ProfileModals';

type ProfileTab = 'overview' | 'experience' | 'education' | 'skills' | 'resume_preview';

export const UserProfileView: React.FC = () => {
  const profile = useProfileStore((s) => s.profile);
  const updatePersonalDetails = useProfileStore((s) => s.updatePersonalDetails);
  const addEducation = useProfileStore((s) => s.addEducation);
  const updateEducation = useProfileStore((s) => s.updateEducation);
  const deleteEducation = useProfileStore((s) => s.deleteEducation);
  const addExperience = useProfileStore((s) => s.addExperience);
  const updateExperience = useProfileStore((s) => s.updateExperience);
  const deleteExperience = useProfileStore((s) => s.deleteExperience);
  const addSkill = useProfileStore((s) => s.addSkill);
  const removeSkill = useProfileStore((s) => s.removeSkill);
  const clearProfile = useProfileStore((s) => s.clearProfile);
  const getSynthesizedResumeText = useProfileStore((s) => s.getSynthesizedResumeText);
  const syncStatus = useProfileStore((s) => s.syncStatus);
  const isSaving = useProfileStore((s) => s.isSaving);
  const syncWithFirestore = useProfileStore((s) => s.syncWithFirestore);
  const syncError = useProfileStore((s) => s.syncError);

  const setActiveTab = useSessionStore((s) => s.setActiveTab);
  const user = useAuthStore((s) => s.user);

  const [activeTab, setActiveSectionTab] = useState<ProfileTab>('overview');
  const [isEditingPersonal, setIsEditingPersonal] = useState(false);
  const [personalForm, setPersonalForm] = useState<PersonalFormState>(() => ({
    fullName: profile.fullName,
    headline: profile.headline,
    bio: profile.bio,
    location: profile.location,
    targetRole: profile.targetRole,
    targetCompany: profile.targetCompany,
    targetLevel: profile.targetLevel,
    githubUrl: profile.githubUrl,
    linkedinUrl: profile.linkedinUrl,
    portfolioUrl: profile.portfolioUrl,
  }));

  const [isEduModalOpen, setIsEduModalOpen] = useState(false);
  const [editingEduId, setEditingEduId] = useState<string | null>(null);
  const [eduForm, setEduForm] = useState<Omit<EducationItem, 'id'>>({
    institution: '',
    degree: '',
    fieldOfStudy: '',
    startYear: '',
    endYear: '',
    grade: '',
    description: '',
  });

  const [isExpModalOpen, setIsExpModalOpen] = useState(false);
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [expForm, setExpForm] = useState<Omit<ExperienceItem, 'id'>>({
    company: '',
    role: '',
    location: '',
    startDate: '',
    endDate: '',
    isCurrent: false,
    description: '',
    technologies: [],
  });
  const [expTechInput, setExpTechInput] = useState('');

  const completionPercentage = useMemo(() => {
    let score = 0;
    if (profile.fullName.trim()) score += 10;
    if (profile.headline.trim()) score += 10;
    if (profile.bio.trim()) score += 15;
    if (profile.targetRole.trim()) score += 10;
    if (profile.education.length > 0) score += 20;
    if (profile.experience.length > 0) score += 20;
    const totalSkills =
      profile.skills.languages.length +
      profile.skills.frameworks.length +
      profile.skills.coreCS.length +
      profile.skills.databasesAndTools.length;
    if (totalSkills >= 5) score += 15;
    return Math.min(100, score);
  }, [profile]);

  const openPersonalEditor = () => {
    setPersonalForm({
      fullName: profile.fullName,
      headline: profile.headline,
      bio: profile.bio,
      location: profile.location,
      targetRole: profile.targetRole,
      targetCompany: profile.targetCompany,
      targetLevel: profile.targetLevel,
      githubUrl: profile.githubUrl,
      linkedinUrl: profile.linkedinUrl,
      portfolioUrl: profile.portfolioUrl,
    });
    setIsEditingPersonal(true);
  };

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    updatePersonalDetails(personalForm);
    setIsEditingPersonal(false);
  };

  const handleOpenAddEdu = () => {
    setEditingEduId(null);
    setEduForm({
      institution: '',
      degree: 'Bachelor of Technology (B.Tech)',
      fieldOfStudy: 'Computer Science',
      startYear: '2020',
      endYear: '2024',
      grade: '',
      description: '',
    });
    setIsEduModalOpen(true);
  };

  const handleOpenEditEdu = (item: EducationItem) => {
    setEditingEduId(item.id);
    setEduForm({
      institution: item.institution,
      degree: item.degree,
      fieldOfStudy: item.fieldOfStudy,
      startYear: item.startYear,
      endYear: item.endYear,
      grade: item.grade || '',
      description: item.description || '',
    });
    setIsEduModalOpen(true);
  };

  const handleSaveEdu = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eduForm.institution.trim() || !eduForm.degree.trim()) return;
    if (editingEduId) updateEducation(editingEduId, eduForm);
    else addEducation(eduForm);
    setIsEduModalOpen(false);
  };

  const handleOpenAddExp = () => {
    setEditingExpId(null);
    setExpForm({
      company: '',
      role: '',
      location: '',
      startDate: '2023',
      endDate: 'Present',
      isCurrent: true,
      description: '',
      technologies: [],
    });
    setExpTechInput('');
    setIsExpModalOpen(true);
  };

  const handleOpenEditExp = (item: ExperienceItem) => {
    setEditingExpId(item.id);
    setExpForm({
      company: item.company,
      role: item.role,
      location: item.location || '',
      startDate: item.startDate,
      endDate: item.endDate,
      isCurrent: item.isCurrent,
      description: item.description,
      technologies: item.technologies || [],
    });
    setExpTechInput((item.technologies || []).join(', '));
    setIsExpModalOpen(true);
  };

  const handleSaveExp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expForm.company.trim() || !expForm.role.trim()) return;

    const parsedTechs = expTechInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const dataToSave = { ...expForm, technologies: parsedTechs };
    if (editingExpId) updateExperience(editingExpId, dataToSave);
    else addExperience(dataToSave);
    setIsExpModalOpen(false);
  };

  const handleExportJson = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(profile, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `${(profile.fullName || 'candidate').replace(/\s+/g, '_')}_profile.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const userDisplayName = user?.displayName || profile.fullName || 'Candidate';

  return (
    <div className="profile-page flex-1 overflow-y-auto scroll-smooth px-6 py-7 lg:px-10 lg:py-8 select-none">
      <div className="max-w-7xl mx-auto space-y-7 pb-8">
        <ProfileHeader
          profile={profile}
          userPhotoUrl={user?.photoURL}
          userDisplayName={userDisplayName}
          completionPercentage={completionPercentage}
          syncStatus={syncStatus}
          isSaving={isSaving}
          syncError={syncError}
          onPracticeWithProfile={() => setActiveTab('setup')}
          onEditDetails={openPersonalEditor}
          onSyncCloud={async () => {
            const ok = await syncWithFirestore();
            if (ok) alert('Profile synced successfully to Cloud Firestore!');
            else if (syncError) alert(`Cloud sync status: ${syncError}`);
          }}
          onExportJson={handleExportJson}
          onClearProfile={() => {
            if (window.confirm('Clear all profile fields? This will overwrite your saved profile.')) {
              clearProfile();
            }
          }}
        />

        <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-gray-900/60 border border-gray-800 overflow-x-auto">
          {[
            { id: 'overview' as ProfileTab, label: 'Profile Overview', icon: User },
            {
              id: 'experience' as ProfileTab,
              label: `Work Experience (${profile.experience.length})`,
              icon: Briefcase,
            },
            {
              id: 'education' as ProfileTab,
              label: `Education (${profile.education.length})`,
              icon: GraduationCap,
            },
            { id: 'skills' as ProfileTab, label: 'Skills & Tech Stack', icon: Wrench },
            { id: 'resume_preview' as ProfileTab, label: 'AI Resume Context', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSectionTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-blue-600/15 border border-blue-500/30 text-blue-300 shadow-sm'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60 border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'overview' && (
          <ProfileOverviewTab
            profile={profile}
            onEditBio={openPersonalEditor}
            onOpenExperienceTab={() => setActiveSectionTab('experience')}
            onOpenEducationTab={() => setActiveSectionTab('education')}
            onOpenSkillsTab={() => setActiveSectionTab('skills')}
            onAddExperience={handleOpenAddExp}
            onAddEducation={handleOpenAddEdu}
            onLaunchMock={() => setActiveTab('setup')}
          />
        )}

        {activeTab === 'experience' && (
          <ProfileExperienceTab
            experience={profile.experience}
            onAdd={handleOpenAddExp}
            onEdit={handleOpenEditExp}
            onDelete={deleteExperience}
          />
        )}

        {activeTab === 'education' && (
          <ProfileEducationTab
            education={profile.education}
            onAdd={handleOpenAddEdu}
            onEdit={handleOpenEditEdu}
            onDelete={deleteEducation}
          />
        )}

        {activeTab === 'skills' && (
          <ProfileSkillsTab
            skills={profile.skills}
            onAddSkill={addSkill}
            onRemoveSkill={removeSkill}
          />
        )}

        {activeTab === 'resume_preview' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight">
                  Synthesized AI Resume Context
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  This structured context is dynamically provided to the AI Interviewer during mock
                  sessions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(getSynthesizedResumeText());
                  alert('Copied AI resume context to clipboard!');
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 border border-gray-700 text-xs font-semibold text-white transition cursor-pointer shrink-0"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Copy Context</span>
              </button>
            </div>

            <div className="p-6 rounded-2xl bg-gray-900 border border-gray-800 font-mono text-xs text-gray-300 leading-relaxed whitespace-pre-wrap overflow-x-auto shadow-inner">
              {getSynthesizedResumeText() || 'Add profile details to generate resume context.'}
            </div>
          </div>
        )}

        <PersonalDetailsModal
          open={isEditingPersonal}
          form={personalForm}
          onChange={setPersonalForm}
          onClose={() => setIsEditingPersonal(false)}
          onSubmit={handleSavePersonal}
        />

        <EducationModal
          open={isEduModalOpen}
          isEditing={Boolean(editingEduId)}
          form={eduForm}
          onChange={setEduForm}
          onClose={() => setIsEduModalOpen(false)}
          onSubmit={handleSaveEdu}
        />

        <ExperienceModal
          open={isExpModalOpen}
          isEditing={Boolean(editingExpId)}
          form={expForm}
          techInput={expTechInput}
          onChange={setExpForm}
          onTechInputChange={setExpTechInput}
          onClose={() => setIsExpModalOpen(false)}
          onSubmit={handleSaveExp}
        />
      </div>
    </div>
  );
};
