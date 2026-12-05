import type { AppSettings } from '../../../../shared/types/settings';

const SETTINGS_STORAGE_KEY = 'prepmate_settings_v1';

const getStorageKey = (field: 'geminiApiKey' | 'groqApiKey'): string => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Record<string, unknown>;
        const val = parsed?.[field];
        if (typeof val === 'string' && val.trim()) {
          return val.trim();
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return '';
};

const getDevEnvKey = (envVar: 'VITE_GEMINI_API_KEY' | 'VITE_GROQ_API_KEY'): string => {
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    const val = import.meta.env[envVar];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  return '';
};

export const resolveGeminiApiKey = (settings: AppSettings): string =>
  settings.geminiApiKey?.trim() ||
  getStorageKey('geminiApiKey') ||
  getDevEnvKey('VITE_GEMINI_API_KEY');

export const resolveGroqApiKey = (settings: AppSettings): string =>
  settings.groqApiKey?.trim() ||
  getStorageKey('groqApiKey') ||
  getDevEnvKey('VITE_GROQ_API_KEY');
