import { create } from 'zustand';
import type {
  AppTab,
  ChatMessage,
  InterviewConfig,
  InterviewMode,
  InterviewSession,
  Scorecard,
} from '../../../shared/types/interview';
import { generateId } from '../../../shared/utils/id';
import { useTelemetryStore } from './telemetryStore';
import { useHistoryStore } from './historyStore';

interface SessionState {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;

  setupDraftMode: InterviewMode;
  setSetupDraftMode: (mode: InterviewMode) => void;

  currentSession: InterviewSession | null;
  startSession: (config: InterviewConfig) => void;
  pauseSession: () => void;
  resumeSession: () => void;
  finishSession: (scorecard: Scorecard) => void;
  cancelSession: () => void;
  loadSession: (sessionId: string) => void;
  clearForSignOut: () => void;

  messages: ChatMessage[];
  addMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  updateLastInterviewerMessage: (chunk: string) => void;
  isAIStreaming: boolean;
  setIsAIStreaming: (streaming: boolean) => void;

  isListening: boolean;
  setIsListening: (listening: boolean) => void;
  isSpeaking: boolean;
  setIsSpeaking: (speaking: boolean) => void;
  interimTranscript: string;
  setInterimTranscript: (text: string) => void;

  codeSnippet: string;
  setCodeSnippet: (code: string) => void;
  selectedLanguage: 'javascript' | 'typescript' | 'python';
  setSelectedLanguage: (lang: 'javascript' | 'typescript' | 'python') => void;
  activeProblemId: string | null;
  setActiveProblemId: (id: string | null) => void;
}

export const getActiveSessionElapsedSeconds = (session: InterviewSession | null, now = Date.now()): number => {
  if (!session) return 0;
  const pausedDurationMs = session.pausedDurationMs ?? 0;
  const endPoint =
    session.status === 'paused' && session.pausedAt
      ? session.pausedAt
      : session.status === 'completed' && session.endTime
        ? session.endTime
        : now;

  return Math.max(0, Math.floor((endPoint - session.startTime - pausedDurationMs) / 1000));
};

export const useSessionStore = create<SessionState>((set, get) => ({
  activeTab: 'dashboard',
  setActiveTab: (tab) =>
    set((state) => {
      if (
        tab !== 'report' &&
        tab !== 'interview' &&
        state.currentSession?.status === 'completed'
      ) {
        return {
          activeTab: tab,
          currentSession: null,
          messages: [],
        };
      }
      return { activeTab: tab };
    }),

  setupDraftMode: 'coding',
  setSetupDraftMode: (mode) => set({ setupDraftMode: mode }),

  currentSession: null,

  startSession: (config) => {
    useTelemetryStore.getState().resetTelemetry();

    const newSession: InterviewSession = {
      id: generateId('session'),
      config,
      status: 'in_progress',
      startTime: Date.now(),
      pausedDurationMs: 0,
      messages: [],
    };

    set({
      currentSession: newSession,
      activeTab: 'interview',
      messages: [],
      interimTranscript: '',
      isAIStreaming: false,
      isListening: false,
      isSpeaking: false,
      codeSnippet: '',
      selectedLanguage: 'javascript',
      activeProblemId: config.dsaProblemId || (config.mode === 'coding' ? 'two-sum' : null),
    });
  },

  pauseSession: () => {
    set((state) => {
      if (!state.currentSession || state.currentSession.status !== 'in_progress') return {};
      return {
        currentSession: {
          ...state.currentSession,
          status: 'paused',
          pausedAt: Date.now(),
        },
      };
    });
  },

  resumeSession: () => {
    set((state) => {
      if (!state.currentSession || state.currentSession.status !== 'paused') return {};
      const addedPause = state.currentSession.pausedAt
        ? Math.max(0, Date.now() - state.currentSession.pausedAt)
        : 0;
      return {
        currentSession: {
          ...state.currentSession,
          status: 'in_progress',
          pausedAt: undefined,
          pausedDurationMs: (state.currentSession.pausedDurationMs ?? 0) + addedPause,
        },
      };
    });
  },

  finishSession: (scorecard) => {
    const state = get();
    if (!state.currentSession || state.currentSession.status === 'completed') return;

    // Persist only schema-allowed Firestore fields (omit in-memory pausedAt/pausedDurationMs)
    const completedSession: InterviewSession = {
      id: state.currentSession.id,
      config: state.currentSession.config,
      status: 'completed',
      startTime: state.currentSession.startTime,
      endTime: Date.now(),
      messages: state.messages,
      scorecard,
      codeSnippet: state.codeSnippet,
      language: state.selectedLanguage,
    };

    set({
      currentSession: completedSession,
      activeTab: 'report',
    });

    useHistoryStore.getState().addCompletedSession(completedSession);
  },

  cancelSession: () => {
    useTelemetryStore.getState().resetTelemetry();
    set({
      currentSession: null,
      activeTab: 'dashboard',
      messages: [],
      isListening: false,
      isSpeaking: false,
      isAIStreaming: false,
      interimTranscript: '',
      codeSnippet: '',
    });
  },

  loadSession: (sessionId) => {
    const found = useHistoryStore.getState().sessionHistory.find((s) => s.id === sessionId);
    if (found) {
      set({
        currentSession: found,
        messages: found.messages,
        activeTab: 'report',
      });
    }
  },

  clearForSignOut: () => {
    useTelemetryStore.getState().resetTelemetry();
    set({
      activeTab: 'dashboard',
      currentSession: null,
      messages: [],
      isAIStreaming: false,
      isListening: false,
      isSpeaking: false,
      interimTranscript: '',
      codeSnippet: '',
      activeProblemId: null,
    });
  },

  messages: [],
  addMessage: (msg) => {
    const newMessage: ChatMessage = {
      ...msg,
      id: generateId('msg'),
      timestamp: Date.now(),
    };
    set((state) => ({ messages: [...state.messages, newMessage] }));
  },

  updateLastInterviewerMessage: (chunk) => {
    set((state) => {
      const msgs = [...state.messages];
      const lastIdx = msgs.length - 1;
      if (lastIdx >= 0 && msgs[lastIdx].role === 'interviewer') {
        msgs[lastIdx] = { ...msgs[lastIdx], content: msgs[lastIdx].content + chunk };
        return { messages: msgs };
      }
      msgs.push({
        id: generateId('msg'),
        role: 'interviewer',
        content: chunk,
        timestamp: Date.now(),
      });
      return { messages: msgs };
    });
  },

  isAIStreaming: false,
  setIsAIStreaming: (streaming) => set({ isAIStreaming: streaming }),

  isListening: false,
  setIsListening: (listening) => set({ isListening: listening }),

  isSpeaking: false,
  setIsSpeaking: (speaking) => set({ isSpeaking: speaking }),

  interimTranscript: '',
  setInterimTranscript: (text) => set({ interimTranscript: text }),

  codeSnippet: '',
  setCodeSnippet: (code) => set({ codeSnippet: code }),

  selectedLanguage: 'javascript',
  setSelectedLanguage: (lang) => set({ selectedLanguage: lang }),

  activeProblemId: null,
  setActiveProblemId: (id) => set({ activeProblemId: id }),
}));
