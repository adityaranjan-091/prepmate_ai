/**
 * Centralised Firebase Firestore service for user-specific activity data:
 *   users/{uid}/interview_sessions/{sessionId}
 *   users/{uid}/mcq_progress/stats
 *   users/{uid}/settings/app
 */

import {
  doc,
  collection,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
  deleteField,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type { InterviewSession } from '../types/interview';
import type { AppSettings } from '../types/settings';
import type { CSSubject } from '../types/mcq';

export interface DbResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
  isUnavailable?: boolean;
}

export interface MCQProgressData {
  answers: Record<string, number>;
  bookmarks: string[];
  subjectScores: Record<CSSubject, { attempted: number; correct: number }>;
  totalAttempted: number;
  totalCorrect: number;
  updatedAt?: unknown;
}

function userRef(uid: string) {
  return doc(db, 'users', uid);
}

function sessionCol(uid: string) {
  return collection(db, 'users', uid, 'interview_sessions');
}

function sessionDoc(uid: string, sessionId: string) {
  return doc(db, 'users', uid, 'interview_sessions', sessionId);
}

function mcqProgressDoc(uid: string) {
  return doc(db, 'users', uid, 'mcq_progress', 'stats');
}

function settingsDoc(uid: string) {
  return doc(db, 'users', uid, 'settings', 'app');
}

function handleError(err: unknown, context: string): DbResult<never> {
  const msg = err instanceof Error ? err.message : String(err);
  const isUnavailable =
    msg.includes('permission-denied') ||
    msg.includes('unavailable') ||
    msg.includes('failed-precondition') ||
    msg.includes('not-found');
  console.warn(`[ActivityDbService] ${context}:`, msg);
  return { success: false, error: msg, isUnavailable };
}

function stripSensitiveSettings(settings: Partial<AppSettings>): Partial<AppSettings> {
  const copy = { ...settings } as Record<string, unknown>;
  delete copy.geminiApiKey;
  delete copy.groqApiKey;
  delete copy.ollamaBaseUrl;
  delete copy.ollamaModel;
  delete copy.enableLocalFallback;
  delete copy.postureAlertSound;
  return copy as Partial<AppSettings>;
}

class ActivityDbService {
  async ensureUserDoc(uid: string): Promise<DbResult> {
    try {
      const ref = userRef(uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return { success: true };
    } catch (err) {
      return handleError(err, 'ensureUserDoc');
    }
  }

  async saveSession(uid: string, session: InterviewSession): Promise<DbResult> {
    if (!uid || !session?.id) return { success: false, error: 'uid and session.id are required.' };
    try {
      const ref = sessionDoc(uid, session.id);
      const payload = JSON.parse(JSON.stringify(session)) as Record<string, unknown>;
      payload.savedAt = serverTimestamp();
      payload.uid = uid;
      await setDoc(ref, payload, { merge: true });
      return { success: true };
    } catch (err) {
      return handleError(err, 'saveSession');
    }
  }

  async getSessions(uid: string): Promise<DbResult<InterviewSession[]>> {
    if (!uid) return { success: false, error: 'uid is required.' };
    try {
      const q = query(sessionCol(uid), orderBy('startTime', 'desc'), limit(100));
      const snap = await getDocs(q);
      const sessions: InterviewSession[] = snap.docs.map((d) => {
        const data = { ...d.data() } as Record<string, unknown>;
        delete data.savedAt;
        delete data.uid;
        return data as unknown as InterviewSession;
      });
      return { success: true, data: sessions };
    } catch (err) {
      return handleError(err, 'getSessions');
    }
  }

  async deleteSession(uid: string, sessionId: string): Promise<DbResult> {
    if (!uid || !sessionId) return { success: false, error: 'uid and sessionId are required.' };
    try {
      await deleteDoc(sessionDoc(uid, sessionId));
      return { success: true };
    } catch (err) {
      return handleError(err, 'deleteSession');
    }
  }

  async saveMCQProgress(uid: string, data: Partial<MCQProgressData>): Promise<DbResult> {
    if (!uid) return { success: false, error: 'uid is required.' };
    try {
      await setDoc(
        mcqProgressDoc(uid),
        {
          ...data,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      return { success: true };
    } catch (err) {
      return handleError(err, 'saveMCQProgress');
    }
  }

  async getMCQProgress(uid: string): Promise<DbResult<MCQProgressData | null>> {
    if (!uid) return { success: false, error: 'uid is required.' };
    try {
      const snap = await getDoc(mcqProgressDoc(uid));
      if (!snap.exists()) return { success: true, data: null };
      const raw = snap.data();
      const data: MCQProgressData = {
        answers: (raw.answers as Record<string, number>) ?? {},
        bookmarks: Array.isArray(raw.bookmarks) ? (raw.bookmarks as string[]) : [],
        subjectScores:
          (raw.subjectScores as Record<CSSubject, { attempted: number; correct: number }>) ?? {},
        totalAttempted: typeof raw.totalAttempted === 'number' ? raw.totalAttempted : 0,
        totalCorrect: typeof raw.totalCorrect === 'number' ? raw.totalCorrect : 0,
      };
      return { success: true, data };
    } catch (err) {
      return handleError(err, 'getMCQProgress');
    }
  }

  async resetMCQProgress(uid: string): Promise<DbResult> {
    if (!uid) return { success: false, error: 'uid is required.' };
    try {
      await setDoc(mcqProgressDoc(uid), {
        answers: {},
        bookmarks: [],
        subjectScores: {},
        totalAttempted: 0,
        totalCorrect: 0,
        updatedAt: serverTimestamp(),
      });
      return { success: true };
    } catch (err) {
      return handleError(err, 'resetMCQProgress');
    }
  }

  async saveSettings(uid: string, settings: Partial<AppSettings>): Promise<DbResult> {
    if (!uid) return { success: false, error: 'uid is required.' };
    try {
      await setDoc(
        settingsDoc(uid),
        {
          ...stripSensitiveSettings(settings),
          geminiApiKey: deleteField(),
          groqApiKey: deleteField(),
          ollamaBaseUrl: deleteField(),
          ollamaModel: deleteField(),
          enableLocalFallback: deleteField(),
          postureAlertSound: deleteField(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      return { success: true };
    } catch (err) {
      return handleError(err, 'saveSettings');
    }
  }

  async getSettings(uid: string): Promise<DbResult<Partial<AppSettings> | null>> {
    if (!uid) return { success: false, error: 'uid is required.' };
    try {
      const snap = await getDoc(settingsDoc(uid));
      if (!snap.exists()) return { success: true, data: null };
      const data = { ...snap.data() } as Record<string, unknown>;
      delete data.updatedAt;
      return { success: true, data: stripSensitiveSettings(data as Partial<AppSettings>) };
    } catch (err) {
      return handleError(err, 'getSettings');
    }
  }
}

export const activityDbService = new ActivityDbService();
