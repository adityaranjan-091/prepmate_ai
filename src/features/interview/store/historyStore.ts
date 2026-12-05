import { create } from 'zustand';
import type { InterviewSession } from '../../../shared/types/interview';
import { activityDbService } from '../../../shared/services/activityDbService';

interface HistoryState {
  sessionHistory: InterviewSession[];
  historyLoading: boolean;
  historyError: string | null;
  currentUserId: string | null;

  initSessionsForUser: (userId: string) => Promise<void>;
  addCompletedSession: (session: InterviewSession) => void;
  deleteSession: (sessionId: string) => void;
  clearForSignOut: () => void;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  sessionHistory: [],
  historyLoading: false,
  historyError: null,
  currentUserId: null,

  initSessionsForUser: async (userId: string) => {
    if (!userId) return;
    set({ sessionHistory: [], historyLoading: true, historyError: null, currentUserId: userId });

    try {
      await activityDbService.ensureUserDoc(userId);
      const result = await activityDbService.getSessions(userId);
      if (result.success && result.data) {
        set({ sessionHistory: result.data, historyLoading: false, historyError: null });
      } else {
        set({ sessionHistory: [], historyLoading: false, historyError: result.error || null });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load session history.';
      set({ historyLoading: false, historyError: msg });
    }
  },

  addCompletedSession: (session) => {
    const { currentUserId } = get();
    set((state) => ({
      sessionHistory: [session, ...state.sessionHistory],
    }));

    if (currentUserId) {
      activityDbService.saveSession(currentUserId, session).catch((err) => {
        console.warn('[HistoryStore] Failed to save session to Firestore:', err);
      });
    }
  },

  deleteSession: (sessionId) => {
    const { currentUserId } = get();
    set((state) => ({
      sessionHistory: state.sessionHistory.filter((s) => s.id !== sessionId),
    }));
    if (currentUserId) {
      activityDbService.deleteSession(currentUserId, sessionId).catch((err) => {
        console.warn('[HistoryStore] Failed to delete session from Firestore:', err);
      });
    }
  },

  clearForSignOut: () => {
    set({
      sessionHistory: [],
      historyLoading: false,
      historyError: null,
      currentUserId: null,
    });
  },
}));
