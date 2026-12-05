import React, { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Cpu,
  Eye,
  EyeOff,
  HardDrive,
  Info,
  Keyboard,
  Loader2,
  ShieldCheck,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useHistoryStore } from '../../features/interview/store/historyStore';
import { useSessionStore } from '../../features/interview/store/sessionStore';
import { useProfileStore } from '../../features/profile/store/profileStore';
import { useSettingsStore } from '../../features/settings/store/settingsStore';

const APP_VERSION = 'v0.1.0';

const SHORTCUTS = [
  { keys: 'Ctrl + K', action: 'Open Command Palette' },
  { keys: 'Ctrl + /', action: 'Toggle Keyboard Shortcuts' },
  { keys: 'Ctrl + Enter', action: 'Run / Submit Code in Studio' },
  { keys: 'Esc', action: 'Close Active Menu or Dialog' },
];

export const Footer: React.FC = () => {
  const activeTab = useSessionStore((s) => s.activeTab);
  const setActiveTab = useSessionStore((s) => s.setActiveTab);
  const currentSession = useSessionStore((s) => s.currentSession);

  const activeProvider = useSettingsStore((s) => s.settings.activeProvider);
  const geminiModel = useSettingsStore((s) => s.settings.geminiModel);
  const groqModel = useSettingsStore((s) => s.settings.groqModel);
  const autoSpeakResponse = useSettingsStore((s) => s.settings.autoSpeakResponse);
  const showTelemetryOverlay = useSettingsStore(
    (s) => s.settings.showTelemetryOverlay,
  );
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  const syncStatus = useProfileStore((s) => s.syncStatus);
  const isSaving = useProfileStore((s) => s.isSaving);
  const syncError = useProfileStore((s) => s.syncError);
  const historyLoading = useHistoryStore((s) => s.historyLoading);
  const historyError = useHistoryStore((s) => s.historyError);

  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showAbout, setShowAbout] = useState(false);

  const shortcutsDialogRef = useRef<HTMLDialogElement | null>(null);
  const aboutDialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);

  const activeModelName =
    activeProvider === 'gemini' ? geminiModel : groqModel;
  const isLiveInterview =
    currentSession?.status === 'in_progress' ||
    currentSession?.status === 'paused';

  useEffect(() => {
    const dialog = shortcutsDialogRef.current;
    if (!dialog) return;
    if (showShortcuts && !dialog.open) {
      dialog.showModal();
    } else if (!showShortcuts && dialog.open) {
      dialog.close();
    }
  }, [showShortcuts]);

  useEffect(() => {
    const dialog = aboutDialogRef.current;
    if (!dialog) return;
    if (showAbout && !dialog.open) {
      dialog.showModal();
    } else if (!showAbout && dialog.open) {
      dialog.close();
    }
  }, [showAbout]);

  // Global Ctrl+/ shortcut to toggle Shortcuts dialog
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        const target = e.target as HTMLElement | null;
        if (target?.closest('.monaco-editor')) {
          return;
        }
        e.preventDefault();
        setShowAbout(false);
        setShowShortcuts((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isSyncBusy = isSaving || historyLoading || syncStatus === 'syncing';
  const hasSyncError = syncStatus === 'error' || Boolean(historyError);

  const syncLabel = isSyncBusy
    ? 'Syncing...'
    : hasSyncError
      ? 'Sync Issue'
      : syncStatus === 'local_only'
        ? 'Local Mode'
        : 'Synced';

  const syncTooltip = hasSyncError
    ? syncError || historyError || 'Cloud sync encountered an error'
    : syncStatus === 'local_only'
      ? 'Local storage active — sign in or check cloud connection in Profile'
      : 'Candidate profile & session history synced to Firebase';

  const isPointOutsideDialog = (
    e: React.PointerEvent<HTMLDialogElement>,
    dialog: HTMLDialogElement | null,
  ) => {
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <>
      <footer
        role="contentinfo"
        className="h-7 shrink-0 px-3 flex items-center justify-between gap-3 border-t border-gray-800/85 bg-gray-950/95 text-[11px] text-gray-400 select-none backdrop-blur-md z-20"
      >
        {/* Left: App Identity + Version, Live Sync State, Active AI Engine */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 text-gray-200 font-medium shrink-0">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isLiveInterview
                  ? 'bg-emerald-400 animate-pulse'
                  : 'bg-blue-500'
              }`}
              aria-hidden="true"
            />
            <span>Prepmate AI</span>
            <span className="font-mono text-[10px] text-gray-500">
              {APP_VERSION}
            </span>
          </div>

          <span className="text-gray-700" aria-hidden="true">
            |
          </span>

          {/* Sync Status Button */}
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            title={syncTooltip}
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors cursor-pointer shrink-0 ${
              hasSyncError
                ? 'text-red-400 hover:bg-red-500/10'
                : isSyncBusy
                  ? 'text-blue-400 hover:bg-blue-500/10'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
            }`}
          >
            {isSyncBusy ? (
              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
            ) : hasSyncError ? (
              <CloudOff className="w-3 h-3" aria-hidden="true" />
            ) : syncStatus === 'local_only' ? (
              <HardDrive className="w-3 h-3 text-gray-400" aria-hidden="true" />
            ) : (
              <Cloud className="w-3 h-3 text-emerald-400" aria-hidden="true" />
            )}
            <span className="font-medium">{syncLabel}</span>
          </button>

          <span className="text-gray-700 hidden sm:inline" aria-hidden="true">
            |
          </span>

          {/* Active Provider & Model Trigger */}
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            title={`Active AI Engine: ${activeProvider.toUpperCase()} (${activeModelName})`}
            className="hidden sm:inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded hover:bg-gray-800/70 hover:text-gray-200 transition-colors cursor-pointer min-w-0"
          >
            <Cpu className="w-3 h-3 text-indigo-400 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[200px]">
              <strong className="font-medium capitalize text-gray-300">
                {activeProvider}
              </strong>
              : {activeModelName}
            </span>
          </button>
        </div>

        {/* Center: Dynamic Session Status / Keyboard Hints */}
        <div className="hidden lg:flex items-center gap-2 text-gray-500 truncate">
          {activeTab === 'interview' && currentSession ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="text-emerald-400 font-medium">
                {currentSession.config.mode}
              </span>
              <span aria-hidden="true">•</span>
              <span>
                Press{' '}
                <kbd className="px-1 py-0.2 bg-gray-800 border border-gray-700 rounded text-gray-300 font-mono text-[10px]">
                  Ctrl+Enter
                </kbd>{' '}
                to submit code
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-2">
              <span>
                <kbd className="px-1 py-0.2 bg-gray-800 border border-gray-700 rounded text-gray-300 font-mono text-[10px]">
                  Ctrl+K
                </kbd>{' '}
                Command Bar
              </span>
              <span aria-hidden="true">•</span>
              <span>
                <kbd className="px-1 py-0.2 bg-gray-800 border border-gray-700 rounded text-gray-300 font-mono text-[10px]">
                  Ctrl+/
                </kbd>{' '}
                Shortcuts
              </span>
            </span>
          )}
        </div>

        {/* Right: Utilitarian Toggles & Quick Dialog Triggers */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Quick Voice Toggle */}
          <button
            type="button"
            aria-pressed={autoSpeakResponse}
            onClick={() =>
              updateSettings({ autoSpeakResponse: !autoSpeakResponse })
            }
            title={
              autoSpeakResponse
                ? 'AI Voice Auto-Speak: On (click to mute)'
                : 'AI Voice Auto-Speak: Muted (click to enable)'
            }
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
              autoSpeakResponse
                ? 'text-blue-400 hover:bg-blue-500/10'
                : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/70'
            }`}
          >
            {autoSpeakResponse ? (
              <Volume2 className="w-3 h-3" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3 h-3" aria-hidden="true" />
            )}
            <span className="hidden md:inline">
              {autoSpeakResponse ? 'Voice' : 'Muted'}
            </span>
          </button>

          {/* Quick Telemetry HUD Toggle */}
          <button
            type="button"
            aria-pressed={showTelemetryOverlay}
            onClick={() =>
              updateSettings({ showTelemetryOverlay: !showTelemetryOverlay })
            }
            title={
              showTelemetryOverlay
                ? 'Live Telemetry HUD: Visible (click to hide)'
                : 'Live Telemetry HUD: Hidden (click to show)'
            }
            className={`hidden md:inline-flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
              showTelemetryOverlay
                ? 'text-emerald-400 hover:bg-emerald-500/10'
                : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/70'
            }`}
          >
            {showTelemetryOverlay ? (
              <Eye className="w-3 h-3" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3 h-3" aria-hidden="true" />
            )}
            <span>HUD</span>
          </button>

          <span className="text-gray-700 hidden sm:inline" aria-hidden="true">
            |
          </span>

          <button
            type="button"
            onClick={() => setShowShortcuts(true)}
            title="Keyboard Shortcuts (Ctrl+/)"
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-gray-800/80 hover:text-gray-200 transition-colors cursor-pointer"
          >
            <Keyboard className="w-3 h-3" aria-hidden="true" />
            <span className="hidden sm:inline">Shortcuts</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            title="Open Preferences & API Keys"
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-gray-800/80 hover:text-gray-200 transition-colors cursor-pointer"
          >
            <Sliders className="w-3 h-3" aria-hidden="true" />
            <span className="hidden sm:inline">Config</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAbout(true)}
            title="About Prepmate AI"
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-gray-800/80 hover:text-gray-200 transition-colors cursor-pointer"
          >
            <Info className="w-3 h-3" aria-hidden="true" />
            <span className="hidden sm:inline">About</span>
          </button>
        </div>
      </footer>

      {/* Shortcuts Dialog */}
      <dialog
        ref={shortcutsDialogRef}
        aria-labelledby="shortcuts-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          setShowShortcuts(false);
        }}
        onClose={() => {
          if (showShortcuts) setShowShortcuts(false);
        }}
        onPointerDown={(e) => {
          pressedOutsideRef.current = isPointOutsideDialog(
            e,
            shortcutsDialogRef.current,
          );
        }}
        onPointerUp={(e) => {
          if (
            pressedOutsideRef.current &&
            isPointOutsideDialog(e, shortcutsDialogRef.current)
          ) {
            setShowShortcuts(false);
          }
          pressedOutsideRef.current = false;
        }}
        className="m-auto w-[min(92vw,26rem)] rounded-2xl border border-gray-800 bg-gray-900 text-gray-100 p-5 shadow-2xl space-y-4 backdrop:bg-slate-950/50 backdrop:backdrop-blur-xs"
      >
        <div className="flex items-center justify-between border-b border-gray-800 pb-3">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-blue-400" aria-hidden="true" />
            <h2
              id="shortcuts-dialog-title"
              className="text-sm font-semibold text-gray-100"
            >
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowShortcuts(false)}
            aria-label="Close shortcuts dialog"
            className="text-gray-400 hover:text-gray-100 p-1 rounded-lg hover:bg-gray-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 text-xs">
          {SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="flex items-center justify-between py-1.5 border-b border-gray-800/60 last:border-0"
            >
              <span className="text-gray-300">{item.action}</span>
              <kbd className="px-2 py-0.5 bg-gray-800 border border-gray-700 rounded text-[11px] font-mono text-gray-200">
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>
      </dialog>

      {/* About Dialog */}
      <dialog
        ref={aboutDialogRef}
        aria-labelledby="about-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          setShowAbout(false);
        }}
        onClose={() => {
          if (showAbout) setShowAbout(false);
        }}
        onPointerDown={(e) => {
          pressedOutsideRef.current = isPointOutsideDialog(
            e,
            aboutDialogRef.current,
          );
        }}
        onPointerUp={(e) => {
          if (
            pressedOutsideRef.current &&
            isPointOutsideDialog(e, aboutDialogRef.current)
          ) {
            setShowAbout(false);
          }
          pressedOutsideRef.current = false;
        }}
        className="m-auto w-[min(92vw,26rem)] rounded-2xl border border-gray-800 bg-gray-900 text-gray-100 p-5 shadow-2xl space-y-4 backdrop:bg-slate-950/50 backdrop:backdrop-blur-xs"
      >
        <div className="flex items-center justify-between border-b border-gray-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="about-dialog-title"
                className="text-sm font-semibold text-gray-100"
              >
                Prepmate AI Desktop
              </h2>
              <p className="text-[11px] text-gray-400">
                {APP_VERSION} • Real-Time Technical Interview Studio
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAbout(false)}
            aria-label="Close about dialog"
            className="text-gray-400 hover:text-gray-100 p-1 rounded-lg hover:bg-gray-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-gray-300 leading-relaxed">
          Built with Tauri, React, TypeScript, and Zustand for realistic coding,
          system design, Core CS, and behavioral mock interviews powered by your
          own Gemini or Groq API keys.
        </p>

        <div className="p-3 rounded-xl bg-gray-800/60 border border-gray-700/60 flex items-center gap-2.5 text-xs text-gray-300">
          <ShieldCheck
            className="w-4 h-4 text-emerald-400 shrink-0"
            aria-hidden="true"
          />
          <span>
            API keys remain local on your device. Session transcripts and
            candidate profiles sync securely with Firebase.
          </span>
        </div>
      </dialog>
    </>
  );
};
