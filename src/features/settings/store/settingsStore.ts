import { create } from 'zustand';
import { AppSettings, DEFAULT_SETTINGS } from '../../../shared/types/settings';
import { activityDbService } from '../../../shared/services/activityDbService';
import { AIService } from '../../interview/services/ai/aiService';

const SETTINGS_STORAGE_KEY = 'prepmate_settings_v1';

const normalizeSettings = (
  base: AppSettings,
  incoming: Record<string, unknown> = {}
): AppSettings => {
  const raw = { ...base, ...incoming } as Record<string, unknown>;
  delete raw.ollamaBaseUrl;
  delete raw.ollamaModel;
  delete raw.enableLocalFallback;
  delete raw.postureAlertSound;

  const activeProvider =
    raw.activeProvider === 'gemini' || raw.activeProvider === 'groq'
      ? raw.activeProvider
      : DEFAULT_SETTINGS.activeProvider;

  const geminiApiKey =
    typeof raw.geminiApiKey === 'string' && raw.geminiApiKey.trim()
      ? raw.geminiApiKey.trim()
      : DEFAULT_SETTINGS.geminiApiKey;

  const groqApiKey =
    typeof raw.groqApiKey === 'string' && raw.groqApiKey.trim()
      ? raw.groqApiKey.trim()
      : DEFAULT_SETTINGS.groqApiKey;

  return {
    ...(raw as unknown as AppSettings),
    activeProvider,
    geminiApiKey,
    groqApiKey,
  };
};

const loadSavedSettings = (): AppSettings => {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return normalizeSettings(DEFAULT_SETTINGS, parsed);
  } catch {
    return DEFAULT_SETTINGS;
  }
};

const persistSettingsLocally = (settings: AppSettings): void => {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn('[SettingsStore] Failed to persist settings to localStorage:', err);
  }
};

interface SettingsState {
  settings: AppSettings;
  currentUserId: string | null;
  aiService: AIService;
  updateSettings: (partial: Partial<AppSettings>) => void;
  initSettingsForUser: (uid: string) => Promise<void>;
  clearUserForSignOut: () => void;
}

const initialSettings = loadSavedSettings();
const sharedAiService = new AIService(initialSettings);

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: initialSettings,
  currentUserId: null,
  aiService: sharedAiService,

  updateSettings: (partial) => {
    const { settings, currentUserId, aiService } = get();
    const merged = normalizeSettings(settings, partial as Record<string, unknown>);
    persistSettingsLocally(merged);
    aiService.updateSettings(merged);
    set({ settings: merged });

    if (currentUserId) {
      activityDbService.saveSettings(currentUserId, merged).catch((err) => {
        console.warn('[SettingsStore] Failed to sync settings to Firestore:', err);
      });
    }
  },

  initSettingsForUser: async (uid: string) => {
    if (!uid) return;
    set({ currentUserId: uid });

    try {
      const settingsResult = await activityDbService.getSettings(uid);
      if (settingsResult.success && settingsResult.data) {
        const merged = normalizeSettings(
          get().settings,
          settingsResult.data as Record<string, unknown>
        );
        persistSettingsLocally(merged);
        get().aiService.updateSettings(merged);
        set({ settings: merged });
      }
    } catch (err) {
      console.warn('[SettingsStore] Failed to load settings from Firestore:', err);
    }
  },

  clearUserForSignOut: () => {
    set({ currentUserId: null });
  },
}));
