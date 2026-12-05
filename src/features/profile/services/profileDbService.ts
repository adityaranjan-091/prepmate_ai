import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../../shared/config/firebase';
import type { UserProfile } from '../../../shared/types/profile';
import type { CandidateLevel } from '../../../shared/types/interview';

export const CANDIDATE_PROFILES_COLLECTION = 'candidate_profiles';

export interface ProfileDbResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  isFirestoreUnavailable?: boolean;
}

const VALID_LEVELS: CandidateLevel[] = ['entry', 'mid', 'senior', 'staff_principal'];

export class ProfileDbService {
  async getProfile(userId: string): Promise<ProfileDbResult<UserProfile | null>> {
    if (!userId?.trim()) {
      return { success: false, error: 'User ID is required to fetch profile.' };
    }

    try {
      const docRef = doc(db, CANDIDATE_PROFILES_COLLECTION, userId.trim());
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const rawData = docSnap.data();
        const rawSkills = (rawData.skills ?? {}) as Record<string, unknown>;
        const targetLevel = VALID_LEVELS.includes(rawData.targetLevel as CandidateLevel)
          ? (rawData.targetLevel as CandidateLevel)
          : 'entry';

        const profile: UserProfile = {
          fullName: typeof rawData.fullName === 'string' ? rawData.fullName : '',
          headline: typeof rawData.headline === 'string' ? rawData.headline : '',
          bio: typeof rawData.bio === 'string' ? rawData.bio : '',
          location: typeof rawData.location === 'string' ? rawData.location : '',
          targetRole: typeof rawData.targetRole === 'string' ? rawData.targetRole : '',
          targetCompany: typeof rawData.targetCompany === 'string' ? rawData.targetCompany : '',
          targetLevel,
          githubUrl: typeof rawData.githubUrl === 'string' ? rawData.githubUrl : '',
          linkedinUrl: typeof rawData.linkedinUrl === 'string' ? rawData.linkedinUrl : '',
          portfolioUrl: typeof rawData.portfolioUrl === 'string' ? rawData.portfolioUrl : '',
          education: Array.isArray(rawData.education) ? rawData.education : [],
          experience: Array.isArray(rawData.experience) ? rawData.experience : [],
          skills: {
            languages: Array.isArray(rawSkills.languages) ? (rawSkills.languages as string[]) : [],
            frameworks: Array.isArray(rawSkills.frameworks) ? (rawSkills.frameworks as string[]) : [],
            coreCS: Array.isArray(rawSkills.coreCS) ? (rawSkills.coreCS as string[]) : [],
            databasesAndTools: Array.isArray(rawSkills.databasesAndTools)
              ? (rawSkills.databasesAndTools as string[])
              : [],
          },
          updatedAt: typeof rawData.updatedAt === 'number' ? rawData.updatedAt : Date.now(),
        };

        return { success: true, data: profile };
      }

      return { success: true, data: null };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to retrieve profile from Firestore.';
      const isUnavailable =
        errorMsg.includes('not-found') ||
        errorMsg.includes('permission-denied') ||
        errorMsg.includes('failed-precondition') ||
        errorMsg.includes('unavailable');

      console.warn('[ProfileDbService] Could not read from Cloud Firestore:', errorMsg);
      return {
        success: false,
        error: errorMsg,
        isFirestoreUnavailable: isUnavailable,
      };
    }
  }

  async saveProfile(userId: string, profile: UserProfile): Promise<ProfileDbResult<void>> {
    if (!userId?.trim()) {
      return { success: false, error: 'User ID is required to save profile.' };
    }

    try {
      const docRef = doc(db, CANDIDATE_PROFILES_COLLECTION, userId.trim());

      const payload = {
        userId: userId.trim(),
        fullName: profile.fullName || '',
        headline: profile.headline || '',
        bio: profile.bio || '',
        location: profile.location || '',
        targetRole: profile.targetRole || '',
        targetCompany: profile.targetCompany || '',
        targetLevel: profile.targetLevel || 'entry',
        githubUrl: profile.githubUrl || '',
        linkedinUrl: profile.linkedinUrl || '',
        portfolioUrl: profile.portfolioUrl || '',
        education: profile.education || [],
        experience: profile.experience || [],
        skills: {
          languages: profile.skills?.languages || [],
          frameworks: profile.skills?.frameworks || [],
          coreCS: profile.skills?.coreCS || [],
          databasesAndTools: profile.skills?.databasesAndTools || [],
        },
        updatedAt: Date.now(),
        lastSyncedAt: serverTimestamp(),
      };

      await setDoc(docRef, payload, { merge: true });
      return { success: true };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to save profile to Firestore.';
      const isUnavailable =
        errorMsg.includes('permission-denied') ||
        errorMsg.includes('failed-precondition') ||
        errorMsg.includes('unavailable');

      console.warn('[ProfileDbService] Could not save to Cloud Firestore:', errorMsg);
      return {
        success: false,
        error: errorMsg,
        isFirestoreUnavailable: isUnavailable,
      };
    }
  }
}

export const profileDbService = new ProfileDbService();
