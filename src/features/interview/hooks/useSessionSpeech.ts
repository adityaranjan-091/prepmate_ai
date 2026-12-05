import { useCallback, useEffect, useRef, useState } from 'react';
import { speechService } from '../services/speechService';
import { useSessionStore } from '../store/sessionStore';
import { useTelemetryStore } from '../store/telemetryStore';
import { useSettingsStore } from '../../settings/store/settingsStore';

export function useSessionSpeech(onCandidateTranscript: (text: string) => void) {
  const isListening = useSessionStore((s) => s.isListening);
  const setIsListening = useSessionStore((s) => s.setIsListening);
  const setIsSpeaking = useSessionStore((s) => s.setIsSpeaking);
  const setInterimTranscript = useSessionStore((s) => s.setInterimTranscript);
  const addFillerWords = useTelemetryStore((s) => s.addFillerWords);

  const ttsVoiceName = useSettingsStore((s) => s.settings.ttsVoiceName);
  const ttsRate = useSettingsStore((s) => s.settings.ttsRate);
  const ttsPitch = useSettingsStore((s) => s.settings.ttsPitch);
  const handsFreeContinuousMode = useSettingsStore((s) => s.settings.handsFreeContinuousMode);

  const [isMuted, setIsMuted] = useState(false);
  const isMutedRef = useRef(isMuted);
  const onTranscriptRef = useRef(onCandidateTranscript);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    onTranscriptRef.current = onCandidateTranscript;
  }, [onCandidateTranscript]);

  useEffect(() => {
    return () => {
      speechService.stopSpeaking();
      speechService.stopListening();
    };
  }, []);

  const stopVoiceRecognition = useCallback(() => {
    speechService.stopListening();
    setIsListening(false);
  }, [setIsListening]);

  const startVoiceRecognition = useCallback(() => {
    speechService.stopSpeaking();
    setIsSpeaking(false);
    speechService.stopListening();
    setIsListening(false);

    speechService.startListening({
      onInterimResult: (text) => {
        setInterimTranscript(text);
      },
      onFinalResult: (text, fillerWords) => {
        setInterimTranscript('');
        if (fillerWords.length > 0) {
          addFillerWords(fillerWords.length);
        }
        if (text.trim()) {
          speechService.stopListening();
          setIsListening(false);
          onTranscriptRef.current(text);
        }
      },
      onError: (err) => {
        console.warn('Speech error:', err);
      },
      onStateChange: (listening) => {
        setIsListening(listening);
      },
    });
  }, [addFillerWords, setInterimTranscript, setIsListening, setIsSpeaking]);

  const playVoiceResponse = useCallback(
    (text: string) => {
      if (isMutedRef.current) return;
      setIsSpeaking(true);
      speechService.speak(text, {
        voiceName: ttsVoiceName || undefined,
        rate: ttsRate,
        pitch: ttsPitch,
        onStart: () => setIsSpeaking(true),
        onEnd: () => {
          setIsSpeaking(false);
          const session = useSessionStore.getState().currentSession;
          if (
            handsFreeContinuousMode &&
            !isMutedRef.current &&
            session?.status === 'in_progress' &&
            session.config.voiceEnabled
          ) {
            startVoiceRecognition();
          }
        },
      });
    },
    [
      ttsVoiceName,
      ttsRate,
      ttsPitch,
      handsFreeContinuousMode,
      setIsSpeaking,
      startVoiceRecognition,
    ]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next) {
        speechService.stopSpeaking();
        setIsSpeaking(false);
      }
      return next;
    });
  }, [setIsSpeaking]);

  return {
    isMuted,
    isMutedRef,
    isListening,
    toggleMute,
    playVoiceResponse,
    startVoiceRecognition,
    stopVoiceRecognition,
  };
}
