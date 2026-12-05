import { create } from 'zustand';
import { activityDbService, type MCQProgressData } from '../../../shared/services/activityDbService';
import type { CSSubject } from '../../../shared/types/mcq';

type SubjectScoresMap = Partial<Record<CSSubject, { attempted: number; correct: number }>>;

interface MCQState {
  answers: Record<string, number>;
  bookmarks: Set<string>;
  subjectScores: SubjectScoresMap;

  isLoading: boolean;
  error: string | null;
  currentUserId: string | null;

  initForUser: (uid: string) => Promise<void>;
  recordAnswer: (
    questionId: string,
    selectedIndex: number,
    correctIndex: number,
    subject: CSSubject
  ) => void;
  toggleBookmark: (questionId: string) => void;
  resetProgress: () => void;
  clearForSignOut: () => void;

  getTotalAttempted: () => number;
  getTotalCorrect: () => number;
  getAccuracyPercent: () => number;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;

const debouncedSave = (uid: string, data: Partial<MCQProgressData>) => {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    activityDbService.saveMCQProgress(uid, data).catch((err) => {
      console.warn('[MCQStore] Failed to save progress to Firestore:', err);
    });
  }, 1500);
};

const sumCorrectFromSubjects = (scores: SubjectScoresMap): number =>
  Object.values(scores).reduce((sum, entry) => sum + (entry?.correct ?? 0), 0);

export const useMCQStore = create<MCQState>((set, get) => ({
  answers: {},
  bookmarks: new Set(),
  subjectScores: {},
  isLoading: false,
  error: null,
  currentUserId: null,

  initForUser: async (uid: string) => {
    if (!uid) return;
    set({
      answers: {},
      bookmarks: new Set(),
      subjectScores: {},
      isLoading: true,
      error: null,
      currentUserId: uid,
    });

    try {
      const result = await activityDbService.getMCQProgress(uid);
      if (result.success && result.data) {
        set({
          answers: result.data.answers ?? {},
          bookmarks: new Set(result.data.bookmarks ?? []),
          subjectScores: result.data.subjectScores ?? {},
          isLoading: false,
        });
      } else {
        set({ isLoading: false });
      }
    } catch (err: unknown) {
      set({
        isLoading: false,
        error: err instanceof Error ? err.message : 'Failed to load MCQ progress.',
      });
    }
  },

  recordAnswer: (questionId, selectedIndex, correctIndex, subject) => {
    const { answers, subjectScores, currentUserId, bookmarks } = get();
    if (answers[questionId] !== undefined) return;

    const isCorrect = selectedIndex === correctIndex;
    const prevSubject = subjectScores[subject] ?? { attempted: 0, correct: 0 };
    const updatedSubjectScores: SubjectScoresMap = {
      ...subjectScores,
      [subject]: {
        attempted: prevSubject.attempted + 1,
        correct: prevSubject.correct + (isCorrect ? 1 : 0),
      },
    };

    const updatedAnswers = { ...answers, [questionId]: selectedIndex };
    const totalAttempted = Object.keys(updatedAnswers).length;
    const totalCorrect = sumCorrectFromSubjects(updatedSubjectScores);

    set({
      answers: updatedAnswers,
      subjectScores: updatedSubjectScores,
    });

    if (currentUserId) {
      debouncedSave(currentUserId, {
        answers: updatedAnswers,
        subjectScores: updatedSubjectScores as Record<CSSubject, { attempted: number; correct: number }>,
        totalAttempted,
        totalCorrect,
        bookmarks: Array.from(bookmarks),
      });
    }
  },

  toggleBookmark: (questionId) => {
    const { bookmarks, currentUserId, answers, subjectScores } = get();
    const next = new Set(bookmarks);
    if (next.has(questionId)) next.delete(questionId);
    else next.add(questionId);

    set({ bookmarks: next });

    if (currentUserId) {
      const totalAttempted = Object.keys(answers).length;
      const totalCorrect = sumCorrectFromSubjects(subjectScores);
      debouncedSave(currentUserId, {
        bookmarks: Array.from(next),
        answers,
        subjectScores: subjectScores as Record<CSSubject, { attempted: number; correct: number }>,
        totalAttempted,
        totalCorrect,
      });
    }
  },

  resetProgress: () => {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    const { currentUserId } = get();
    set({
      answers: {},
      bookmarks: new Set(),
      subjectScores: {},
    });

    if (currentUserId) {
      activityDbService.resetMCQProgress(currentUserId).catch((err) => {
        console.warn('[MCQStore] Failed to reset MCQ progress in Firestore:', err);
      });
    }
  },

  clearForSignOut: () => {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    set({
      answers: {},
      bookmarks: new Set(),
      subjectScores: {},
      isLoading: false,
      error: null,
      currentUserId: null,
    });
  },

  getTotalAttempted: () => Object.keys(get().answers).length,
  getTotalCorrect: () => sumCorrectFromSubjects(get().subjectScores),
  getAccuracyPercent: () => {
    const attempted = get().getTotalAttempted();
    const correct = get().getTotalCorrect();
    return attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
  },
}));
