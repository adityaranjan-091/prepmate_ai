import React from 'react';
import {
  MapPin,
  Building,
  Sparkles,
  Edit3,
  Check,
  Cloud,
  CloudOff,
  RefreshCw,
  Download,
  RotateCcw,
} from 'lucide-react';
import type { CandidateLevel } from '../../../shared/types/interview';
import type { UserProfile } from '../../../shared/types/profile';
import type { SyncStatus } from '../store/profileStore';
import { sanitizeExternalUrl } from '../../../shared/utils/url';

interface ProfileHeaderProps {
  profile: UserProfile;
  userPhotoUrl?: string | null;
  userDisplayName: string;
  completionPercentage: number;
  syncStatus: SyncStatus;
  isSaving: boolean;
  syncError: string | null;
  onPracticeWithProfile: () => void;
  onEditDetails: () => void;
  onSyncCloud: () => void;
  onExportJson: () => void;
  onClearProfile: () => void;
}

const formatLevel = (lvl: CandidateLevel): string =>
  ({
    entry: 'Junior / Entry Level',
    mid: 'Mid-Level SWE',
    senior: 'Senior SWE',
    staff_principal: 'Staff / Principal',
  })[lvl] || lvl;

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  profile,
  userPhotoUrl,
  userDisplayName,
  completionPercentage,
  syncStatus,
  isSaving,
  syncError,
  onPracticeWithProfile,
  onEditDetails,
  onSyncCloud,
  onExportJson,
  onClearProfile,
}) => {
  const safeGithubUrl = sanitizeExternalUrl(profile.githubUrl);
  const safeLinkedinUrl = sanitizeExternalUrl(profile.linkedinUrl);

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-gray-900 via-gray-900/95 to-blue-950/40 border border-gray-800 p-6 lg:p-8 shadow-2xl">
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-start justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-start gap-5">
          <div className="relative shrink-0">
            {userPhotoUrl ? (
              <img
                src={userPhotoUrl}
                alt={userDisplayName}
                className="w-20 h-20 rounded-2xl object-cover ring-2 ring-blue-500/40 shadow-xl"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 grid place-items-center text-white text-2xl font-bold shadow-xl ring-2 ring-white/10 uppercase">
                {userDisplayName.slice(0, 2)}
              </div>
            )}
            <span className="absolute -bottom-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-500 border-2 border-gray-900 flex items-center justify-center shadow-md">
              <Check className="w-3 h-3 text-white stroke-[3]" />
            </span>
          </div>

          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
                {profile.fullName || userDisplayName}
              </h1>
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20">
                {formatLevel(profile.targetLevel)}
              </span>
              {profile.targetRole && (
                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Target: {profile.targetRole}
                </span>
              )}
            </div>

            <p className="text-sm text-gray-300 max-w-2xl leading-relaxed">
              {profile.headline || 'Software Engineer targeting high-scale tech companies.'}
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-0.5 text-xs text-gray-400">
              {profile.location && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                  {profile.location}
                </span>
              )}
              {profile.targetCompany && (
                <span className="flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                  Targeting:{' '}
                  <span className="text-gray-200 font-medium">{profile.targetCompany}</span>
                </span>
              )}
              {safeGithubUrl && (
                <a
                  href={safeGithubUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex items-center gap-1.5 hover:text-white transition"
                >
                  <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                  <span>GitHub</span>
                </a>
              )}
              {safeLinkedinUrl && (
                <a
                  href={safeLinkedinUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex items-center gap-1.5 hover:text-blue-400 transition"
                >
                  <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24">
                    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                  </svg>
                  <span>LinkedIn</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onPracticeWithProfile}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-xs font-semibold text-white shadow-lg shadow-blue-500/25 transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Practice with Profile</span>
          </button>

          <button
            type="button"
            onClick={onEditDetails}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-gray-800/80 hover:bg-gray-700/80 border border-gray-700 text-xs font-medium text-gray-200 hover:text-white transition cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5 text-blue-400" />
            <span>Edit Details</span>
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-6 pt-5 border-t border-gray-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-gray-400">Profile Readiness:</span>
            <div className="w-36 bg-gray-800 h-2 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-blue-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
            <span className="text-xs font-bold text-emerald-400 font-mono tabular-nums">
              {completionPercentage}%
            </span>
          </div>

          {syncStatus === 'synced' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium text-emerald-400 border border-emerald-500/25 bg-emerald-500/10">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <Cloud className="w-3.5 h-3.5" />
              <span>Cloud Synced (Firestore)</span>
            </span>
          ) : syncStatus === 'syncing' || isSaving ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium text-blue-400 border border-blue-500/25 bg-blue-500/10">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Syncing to Cloud...</span>
            </span>
          ) : syncStatus === 'error' ? (
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium text-red-400 border border-red-500/25 bg-red-500/10"
              title={syncError || 'Sync failed'}
            >
              <CloudOff className="w-3.5 h-3.5" />
              <span>Cloud Sync Error (Check Rules)</span>
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium text-gray-400 border border-gray-700/70 bg-gray-800/60"
              title="Firestore not configured yet or offline"
            >
              <CloudOff className="w-3.5 h-3.5 text-gray-500" />
              <span>Local Storage Active</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs text-gray-400">
          <button
            type="button"
            onClick={onSyncCloud}
            className="hover:text-blue-400 transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800/70 hover:bg-gray-800 border border-gray-700/70 cursor-pointer font-medium"
            title="Force sync to Cloud Firestore"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isSaving ? 'animate-spin text-blue-400' : 'text-gray-400'}`}
            />
            <span>Sync Cloud</span>
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="hover:text-white transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800/40 hover:bg-gray-800 border border-gray-800 cursor-pointer"
            title="Download Profile JSON"
          >
            <Download className="w-3.5 h-3.5 text-gray-500" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={onClearProfile}
            className="hover:text-amber-400 transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800/40 hover:bg-gray-800 border border-gray-800 cursor-pointer"
            title="Clear all profile fields"
          >
            <RotateCcw className="w-3.5 h-3.5 text-gray-500" />
            <span>Clear Profile</span>
          </button>
        </div>
      </div>

      <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
    </section>
  );
};
