import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  MessageSquare,
  Loader2,
  Bot,
  User,
  AlertCircle,
  X,
} from 'lucide-react';
import {
  getActiveSessionElapsedSeconds,
  useSessionStore,
} from '../store/sessionStore';
import { useTelemetryStore } from '../store/telemetryStore';
import { useSettingsStore } from '../../settings/store/settingsStore';
import { useAuthStore } from '../../auth/store/authStore';
import { useProfileStore } from '../../profile/store/profileStore';
import { speechService } from '../services/speechService';
import type { ChatMessage, InterviewMode } from '../../../shared/types/interview';
import { AIInterviewerAvatar } from './AIInterviewerAvatar';
import { WebcamMonitor } from './WebcamMonitor';
import { CodingWorkspace } from './CodingWorkspace';
import { BehavioralHelper } from './BehavioralHelper';
import { SystemDesignWorkspace } from './SystemDesignWorkspace';
import { StudioHeader, type LayoutMode, type WorkspaceMode } from './StudioHeader';
import { FinishSessionModal } from './FinishSessionModal';
import { useSessionSpeech } from '../hooks/useSessionSpeech';

const QUICK_PROMPTS = [
  {
    label: 'Ask for a hint',
    prompt: 'Could you give me a slight Socratic hint for this approach?',
  },
  {
    label: 'Clarify requirements',
    prompt: 'Before writing the code, can I clarify edge cases and input constraints?',
  },
  {
    label: 'Discuss complexity',
    prompt: "I'd like to discuss the time and space complexity trade-offs.",
  },
  {
    label: 'Repeat question',
    prompt: 'Could you please rephrase or repeat the last question?',
  },
];

function getInitialWorkspace(mode?: InterviewMode): {
  workspace: WorkspaceMode | null;
  layout: LayoutMode;
} {
  if (mode === 'coding') return { workspace: 'coding', layout: 'split' };
  if (mode === 'system_design') return { workspace: 'system_design', layout: 'split' };
  if (mode === 'behavioral') return { workspace: 'behavioral', layout: 'split' };
  return { workspace: null, layout: 'dialogue' };
}

export const InterviewRoom: React.FC = () => {
  const userDisplayName = useAuthStore((s) => s.user?.displayName);
  const profileFullName = useProfileStore((s) => s.profile.fullName);

  const currentSession = useSessionStore((s) => s.currentSession);
  const messages = useSessionStore((s) => s.messages);
  const addMessage = useSessionStore((s) => s.addMessage);
  const updateLastInterviewerMessage = useSessionStore((s) => s.updateLastInterviewerMessage);
  const isAIStreaming = useSessionStore((s) => s.isAIStreaming);
  const setIsAIStreaming = useSessionStore((s) => s.setIsAIStreaming);
  const isSpeaking = useSessionStore((s) => s.isSpeaking);
  const setIsSpeaking = useSessionStore((s) => s.setIsSpeaking);
  const interimTranscript = useSessionStore((s) => s.interimTranscript);
  const codeSnippet = useSessionStore((s) => s.codeSnippet);
  const finishSession = useSessionStore((s) => s.finishSession);
  const cancelSession = useSessionStore((s) => s.cancelSession);

  const autoSpeakResponse = useSettingsStore((s) => s.settings.autoSpeakResponse);
  const aiService = useSettingsStore((s) => s.aiService);

  const initialStage = getInitialWorkspace(currentSession?.config.mode);
  const [typedMessage, setTypedMessage] = useState('');
  const [activeWorkspaceMode, setActiveWorkspaceMode] = useState<WorkspaceMode | null>(
    initialStage.workspace
  );
  const [layoutMode, setLayoutMode] = useState<LayoutMode>(initialStage.layout);
  const [compactVideo, setCompactVideo] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [aiErrorMessage, setAiErrorMessage] = useState<string | null>(null);
  const [finishError, setFinishError] = useState<string | null>(null);

  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const hasGreetedRef = useRef(false);
  const streamAbortRef = useRef<AbortController | null>(null);

  const handleCandidateReplyRef = useRef<(text: string) => Promise<void>>(async () => {});

  const {
    isMuted,
    isMutedRef,
    isListening,
    toggleMute,
    playVoiceResponse,
    startVoiceRecognition,
    stopVoiceRecognition,
  } = useSessionSpeech((text) => {
    void handleCandidateReplyRef.current(text);
  });

  useEffect(() => {
    return () => {
      streamAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, interimTranscript]);

  const streamInterviewerTurn = useCallback(
    async (history: ChatMessage[], codeContext: string, fallbackErrorHint: string) => {
      const session = useSessionStore.getState().currentSession;
      if (!session) return;

      streamAbortRef.current?.abort();
      const controller = new AbortController();
      streamAbortRef.current = controller;

      setIsAIStreaming(true);

      try {
        await aiService.generateInterviewerResponse(
          session.config,
          history,
          codeContext,
          {
            onChunk: (chunk) => {
              updateLastInterviewerMessage(chunk);
              setAiErrorMessage(null);
            },
            onComplete: (full) => {
              setIsAIStreaming(false);
              setAiErrorMessage(null);
              if (autoSpeakResponse && !isMutedRef.current) {
                playVoiceResponse(full);
              }
            },
            onError: (err) => {
              if (err.name === 'AbortError') return;
              setIsAIStreaming(false);
              setAiErrorMessage(`${err.message} ${fallbackErrorHint}`);
              console.error('Interviewer response error:', err);
            },
          },
          controller.signal
        );
      } catch (err: unknown) {
        if ((err as Error).name === 'AbortError') return;
        setIsAIStreaming(false);
        const message = err instanceof Error ? err.message : 'Unexpected AI streaming error';
        setAiErrorMessage(`${message} ${fallbackErrorHint}`);
      }
    },
    [aiService, autoSpeakResponse, isMutedRef, playVoiceResponse, setIsAIStreaming, updateLastInterviewerMessage]
  );

  useEffect(() => {
    if (!currentSession || messages.length > 0 || hasGreetedRef.current) return;
    hasGreetedRef.current = true;

    const candidateName = profileFullName.trim() || userDisplayName?.trim() || 'the candidate';
    const greetingPrompt: ChatMessage = {
      id: 'system-init',
      role: 'candidate',
      content: `Hello, I am ${candidateName}. I am ready for the ${currentSession.config.targetRole} interview at ${currentSession.config.targetCompany}. Please introduce yourself naturally and begin with one opening question.`,
      timestamp: currentSession.startTime,
    };

    void streamInterviewerTurn(
      [greetingPrompt],
      '',
      'Verify your API key in Settings if this persists.'
    );
  }, [currentSession, messages.length, profileFullName, userDisplayName, streamInterviewerTurn]);

  const handleCandidateReply = useCallback(
    async (text: string) => {
      const store = useSessionStore.getState();
      if (!text.trim() || !store.currentSession || store.isAIStreaming) return;

      speechService.stopSpeaking();
      setIsSpeaking(false);

      const trimmed = text.trim();
      addMessage({ role: 'candidate', content: trimmed });
      setTypedMessage('');

      const latestMessages = useSessionStore.getState().messages;
      const latestCode = useSessionStore.getState().codeSnippet;

      await streamInterviewerTurn(
        latestMessages,
        latestCode,
        'Check Settings if your key quota was exceeded.'
      );
    },
    [addMessage, setIsSpeaking, streamInterviewerTurn]
  );

  useEffect(() => {
    handleCandidateReplyRef.current = handleCandidateReply;
  }, [handleCandidateReply]);

  const handleConfirmFinish = async () => {
    const store = useSessionStore.getState();
    const session = store.currentSession;
    if (!session || isFinishing) return;

    setIsFinishing(true);
    setFinishError(null);
    streamAbortRef.current?.abort();
    speechService.stopSpeaking();
    speechService.stopListening();
    setIsSpeaking(false);
    stopVoiceRecognition();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    try {
      const candidateWords = store.messages
        .filter((m) => m.role === 'candidate')
        .reduce((acc, m) => acc + m.content.trim().split(/\s+/).filter(Boolean).length, 0);

      const elapsedSeconds = getActiveSessionElapsedSeconds(session);
      const telemetrySummary = useTelemetryStore
        .getState()
        .getTelemetrySummary(elapsedSeconds, candidateWords);

      const scorecard = await aiService.generateEvaluationReport(
        session.config,
        store.messages,
        store.codeSnippet,
        session.id,
        telemetrySummary,
        controller.signal
      );

      setShowFinishConfirm(false);
      finishSession(scorecard);
    } catch (err) {
      console.error('Error generating scorecard:', err);
      setFinishError(
        err instanceof Error
          ? `AI evaluation failed: ${err.message}`
          : 'AI evaluation failed. Check your provider settings and try again.'
      );
    } finally {
      clearTimeout(timeoutId);
      setIsFinishing(false);
    }
  };

  const handleSelectWorkspaceTab = (id: WorkspaceMode) => {
    if (activeWorkspaceMode === id && layoutMode !== 'dialogue') {
      setActiveWorkspaceMode(null);
      setLayoutMode('dialogue');
      return;
    }
    setActiveWorkspaceMode(id);
    setLayoutMode('split');
  };

  const handleChangeLayoutMode = (nextLayout: LayoutMode) => {
    if (nextLayout !== 'dialogue' && !activeWorkspaceMode) {
      setActiveWorkspaceMode('coding');
    }
    setLayoutMode(nextLayout);
  };

  const handleEndWithoutScorecard = () => {
    speechService.stopSpeaking();
    speechService.stopListening();
    setFinishError(null);
    setShowFinishConfirm(false);
    cancelSession();
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden px-4 py-3.5 lg:px-5 lg:py-4 gap-3.5 bg-gray-950">
      <StudioHeader
        config={currentSession?.config}
        isAIStreaming={isAIStreaming}
        isSpeaking={isSpeaking}
        isListening={isListening}
        activeWorkspaceMode={activeWorkspaceMode}
        layoutMode={layoutMode}
        compactVideo={compactVideo}
        onSelectWorkspaceTab={handleSelectWorkspaceTab}
        onChangeLayoutMode={handleChangeLayoutMode}
        onToggleCompactVideo={() => setCompactVideo((prev) => !prev)}
        onRequestFinish={() => setShowFinishConfirm(true)}
      />

      <div className="flex-1 grid grid-cols-12 gap-3.5 min-h-0 overflow-hidden">
        {/* Live Dialogue Stage */}
        <section
          className={`flex flex-col gap-3 min-h-0 transition-all duration-300 ${
            layoutMode === 'dialogue'
              ? 'col-span-12 max-w-4xl mx-auto w-full'
              : layoutMode === 'workspace'
                ? 'hidden'
                : 'col-span-12 lg:col-span-6 xl:col-span-7'
          }`}
        >
          <div className="shrink-0">
            <div className="grid grid-cols-2 gap-2.5">
              <AIInterviewerAvatar
                isSpeaking={isSpeaking}
                isListening={isListening}
                isAIStreaming={isAIStreaming}
                companyName={currentSession?.config.targetCompany || 'Tech'}
                compact={compactVideo}
              />
              <WebcamMonitor
                enabled={currentSession?.config.videoEnabled ?? true}
                compact={compactVideo}
              />
            </div>
          </div>

          <div className="flex-1 rounded-2xl bg-gray-900/40 border border-gray-800 flex flex-col overflow-hidden shadow-xl min-h-0">
            <div className="shrink-0 px-4 py-3 border-b border-gray-800/90 bg-gray-900/70 flex items-center justify-between select-none">
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-200">
                <span className="grid place-items-center w-6 h-6 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
                </span>
                <span>Live Dialogue &amp; Notes</span>
              </div>
              <span className="text-[10px] text-gray-400 font-mono tabular-nums px-2.5 py-0.5 rounded-full bg-gray-950/80 border border-gray-800">
                {messages.length} {messages.length === 1 ? 'exchange' : 'exchanges'}
              </span>
            </div>

            {aiErrorMessage && (
              <div
                role="alert"
                className="shrink-0 mx-3.5 mt-3 p-3 rounded-xl bg-amber-950/40 border border-amber-800/60 flex items-start justify-between gap-2 text-xs"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-amber-200 leading-relaxed">{aiErrorMessage}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAiErrorMessage(null)}
                  aria-label="Dismiss warning"
                  className="text-amber-400 hover:text-white p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4 text-xs scroll-smooth select-text bg-gray-950/60 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-gray-800 [&::-webkit-scrollbar-thumb]:rounded-full">
              {messages.length === 0 && !isAIStreaming && !interimTranscript && (
                <div className="h-full flex flex-col items-center justify-center text-center gap-2.5 text-gray-500 py-8 select-none">
                  <span className="grid place-items-center w-11 h-11 rounded-2xl bg-gray-900 border border-gray-800">
                    <MessageSquare className="w-4 h-4 text-blue-400" />
                  </span>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-gray-300">Interview stage is ready</p>
                    <p className="text-[11px] text-gray-500 max-w-xs leading-relaxed">
                      Your conversation with the AI interviewer will appear here. Speak or type
                      below.
                    </p>
                  </div>
                </div>
              )}

              {messages.map((msg) => {
                const isCandidate = msg.role === 'candidate';
                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2.5 ${isCandidate ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    <div
                      className={`grid place-items-center w-6 h-6 shrink-0 rounded-full border text-[11px] select-none ${
                        isCandidate
                          ? 'bg-blue-600/20 border-blue-500/40 text-blue-300'
                          : 'bg-gray-800 border-gray-700 text-gray-300'
                      }`}
                    >
                      {isCandidate ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
                    </div>

                    <div
                      className={`flex flex-col max-w-[85%] ${isCandidate ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-1.5 mb-1 text-[10px] text-gray-500 select-none">
                        <span className="font-semibold text-gray-300">
                          {isCandidate
                            ? 'You'
                            : `${currentSession?.config.targetCompany || 'AI'} Interviewer`}
                        </span>
                        <span>•</span>
                        <span className="tabular-nums">
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <div
                        className={`rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap break-words shadow-sm text-xs ${
                          isCandidate
                            ? 'bg-blue-600 text-white rounded-br-sm'
                            : 'bg-gray-900/95 text-gray-200 border border-gray-800 rounded-bl-sm'
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>
                  </div>
                );
              })}

              {isAIStreaming &&
                (messages.length === 0 || messages[messages.length - 1]?.role === 'candidate') && (
                  <div className="flex items-end gap-2.5">
                    <div className="grid place-items-center w-6 h-6 shrink-0 rounded-full bg-gray-800 border border-gray-700 text-gray-300">
                      <Bot className="w-3 h-3" />
                    </div>
                    <div className="flex items-center gap-1 px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-gray-900 border border-gray-800">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce" />
                    </div>
                  </div>
                )}

              {interimTranscript && (
                <div className="flex flex-col items-end gap-1">
                  <span className="flex items-center gap-1 text-[10px] text-blue-400 select-none">
                    <Mic className="w-3 h-3 animate-pulse" />
                    Transcribing speech...
                  </span>
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm px-3.5 py-2 bg-blue-950/40 border border-blue-500/30 text-blue-200 text-xs italic animate-pulse">
                    “{interimTranscript}…”
                  </div>
                </div>
              )}

              <div ref={transcriptEndRef} />
            </div>

            <div className="shrink-0 px-3.5 py-2 flex items-center gap-1.5 overflow-x-auto border-t border-gray-800/80 bg-gray-950/90 select-none">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp.label}
                  type="button"
                  onClick={() => void handleCandidateReply(qp.prompt)}
                  disabled={isAIStreaming}
                  className="px-2.5 py-1 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 hover:border-gray-700 text-[11px] font-medium text-gray-300 hover:text-white whitespace-nowrap transition cursor-pointer disabled:opacity-50"
                >
                  {qp.label}
                </button>
              ))}
            </div>

            <div className="shrink-0 p-3 border-t border-gray-800 bg-gray-900/80">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (isListening) stopVoiceRecognition();
                    else startVoiceRecognition();
                  }}
                  disabled={isAIStreaming}
                  aria-label={isListening ? 'Stop voice recording' : 'Start voice recording'}
                  aria-pressed={isListening}
                  className={`grid place-items-center w-10 h-10 shrink-0 rounded-xl transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    isListening
                      ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse'
                      : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/30 active:scale-95'
                  }`}
                  title={isListening ? 'Stop recording' : 'Speak to interviewer'}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Unmute AI Voice' : 'Mute AI Voice'}
                  aria-pressed={isMuted}
                  className={`grid place-items-center w-10 h-10 shrink-0 rounded-xl border transition cursor-pointer ${
                    isMuted
                      ? 'bg-gray-950 text-gray-500 border-gray-800'
                      : 'bg-gray-800 hover:bg-gray-700 text-gray-300 border-gray-700'
                  }`}
                  title={isMuted ? 'Unmute AI Voice' : 'Mute AI Voice'}
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                <input
                  type="text"
                  value={typedMessage}
                  onChange={(e) => setTypedMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleCandidateReply(typedMessage);
                    }
                  }}
                  aria-label="Message to interviewer"
                  placeholder={
                    isListening
                      ? 'Transcribing your voice...'
                      : 'Type your answer or speak with mic...'
                  }
                  className="flex-1 min-w-0 h-10 bg-gray-950 border border-gray-800 hover:border-gray-700 rounded-xl px-3.5 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-blue-500 transition"
                />

                <button
                  type="button"
                  onClick={() => void handleCandidateReply(typedMessage)}
                  disabled={!typedMessage.trim() || isAIStreaming}
                  aria-label="Send message"
                  className="grid place-items-center w-10 h-10 shrink-0 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 text-white disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  {isAIStreaming ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Dynamic Engineering Workspace */}
        <section
          className={`relative flex flex-col min-h-0 transition-all duration-300 ${
            layoutMode === 'workspace'
              ? 'col-span-12'
              : layoutMode === 'dialogue'
                ? 'hidden'
                : 'col-span-12 lg:col-span-6 xl:col-span-5'
          }`}
        >
          {activeWorkspaceMode && (
            <button
              type="button"
              onClick={() => {
                setActiveWorkspaceMode(null);
                setLayoutMode('dialogue');
              }}
              aria-label="Hide helper workspace"
              title="Hide helper workspace"
              className="absolute right-3 top-14 z-30 grid place-items-center w-8 h-8 rounded-lg border border-gray-700 bg-gray-900/95 text-gray-300 hover:text-white hover:bg-gray-800 shadow-lg transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {activeWorkspaceMode === 'coding' && (
            <CodingWorkspace
              problemId={currentSession?.config.dsaProblemId || 'two-sum'}
              onAskForHint={(hintIdx) => {
                void handleCandidateReply(
                  `I'm considering the approach, could you give me a slight hint for part ${hintIdx}?`
                );
              }}
            />
          )}

          {activeWorkspaceMode === 'system_design' && <SystemDesignWorkspace />}

          {activeWorkspaceMode === 'behavioral' && <BehavioralHelper />}
        </section>
      </div>

      <FinishSessionModal
        open={showFinishConfirm}
        targetRole={currentSession?.config.targetRole}
        messageCount={messages.length}
        hasCode={Boolean(codeSnippet?.trim())}
        isFinishing={isFinishing}
        finishError={finishError}
        onClose={() => setShowFinishConfirm(false)}
        onConfirm={() => void handleConfirmFinish()}
        onEndWithoutScorecard={handleEndWithoutScorecard}
      />
    </div>
  );
};
