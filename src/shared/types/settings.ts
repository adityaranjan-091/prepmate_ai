import type { AIProvider } from './interview';

export type InterviewerPersonality =
  | 'friendly'
  | 'balanced'
  | 'rigorous_faang'
  | 'stress_test';

export interface AppSettings {
  // Provider settings
  activeProvider: AIProvider;
  geminiApiKey: string;
  geminiModel: string;
  groqApiKey: string;
  groqModel: string;

  // Voice settings
  ttsVoiceName: string;
  ttsRate: number; // 0.8 to 1.4
  ttsPitch: number; // 0.8 to 1.2
  autoSpeakResponse: boolean;
  handsFreeContinuousMode: boolean;

  // Vision settings
  webcamDeviceId: string;
  showTelemetryOverlay: boolean;
  eyeContactThreshold: number;

  // Interviewer Persona
  interviewerPersonality: InterviewerPersonality;
}

const getDevEnvKey = (key: 'VITE_GEMINI_API_KEY' | 'VITE_GROQ_API_KEY'): string => {
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    const value = import.meta.env[key];
    return typeof value === 'string' ? value.trim() : '';
  }
  return '';
};

export const DEFAULT_SETTINGS: AppSettings = {
  activeProvider: 'gemini',
  geminiApiKey: getDevEnvKey('VITE_GEMINI_API_KEY'),
  geminiModel: 'gemini-1.5-flash',
  groqApiKey: getDevEnvKey('VITE_GROQ_API_KEY'),
  groqModel: 'llama-3.3-70b-versatile',

  ttsVoiceName: '',
  ttsRate: 1.0,
  ttsPitch: 1.0,
  autoSpeakResponse: true,
  handsFreeContinuousMode: false,

  webcamDeviceId: '',
  showTelemetryOverlay: true,
  eyeContactThreshold: 65,

  interviewerPersonality: 'balanced',
};
