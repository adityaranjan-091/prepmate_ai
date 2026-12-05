import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BookOpenCheck,
  History,
  Info,
  Keyboard,
  LayoutDashboard,
  Pause,
  Play,
  Search,
  Settings,
  Sparkles,
  Terminal,
  UserCircle2,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useSessionStore } from '../../features/interview/store/sessionStore';
import { useSettingsStore } from '../../features/settings/store/settingsStore';
import type { AppTab } from '../../shared/types/interview';

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  onOpenShortcuts?: () => void;
}

interface CommandItem {
  id: string;
  label: string;
  description: string;
  category: 'Navigation' | 'Quick Start' | 'Session & Audio' | 'Preferences';
  shortcut?: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  perform: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  onOpenShortcuts,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const pressedOutsideRef = useRef(false);

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const activeTab = useSessionStore((s) => s.activeTab);
  const setActiveTab = useSessionStore((s) => s.setActiveTab);
  const setSetupDraftMode = useSessionStore((s) => s.setSetupDraftMode);
  const currentSession = useSessionStore((s) => s.currentSession);
  const pauseSession = useSessionStore((s) => s.pauseSession);
  const resumeSession = useSessionStore((s) => s.resumeSession);

  const autoSpeakResponse = useSettingsStore((s) => s.settings.autoSpeakResponse);
  const showTelemetryOverlay = useSettingsStore(
    (s) => s.settings.showTelemetryOverlay,
  );
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const commands = useMemo<CommandItem[]>(() => {
    const goTo = (tab: AppTab) => {
      setActiveTab(tab);
      onClose();
    };

    const items: CommandItem[] = [
      {
        id: 'nav-dashboard',
        label: 'Overview Dashboard',
        description: 'View readiness metrics, recent activity, and quick tracks',
        category: 'Navigation',
        keywords: 'home dashboard overview analytics readiness',
        icon: LayoutDashboard,
        perform: () => goTo('dashboard'),
      },
      {
        id: 'nav-core-cs',
        label: 'Core CS Knowledge Track',
        description: 'Practice OS, DBMS, Networking, and System Design fundamentals',
        category: 'Navigation',
        keywords: 'core cs fundamentals theory dbms operating systems networks',
        icon: BookOpenCheck,
        perform: () => goTo('core_cs'),
      },
      {
        id: 'nav-setup',
        label: 'Mock Interview Studio',
        description: 'Configure track, difficulty, and AI persona for a new session',
        category: 'Navigation',
        keywords: 'setup mock studio new interview start',
        icon: Terminal,
        perform: () => goTo('setup'),
      },
      {
        id: 'nav-history',
        label: 'Session History',
        description: 'Review past interview scorecards and AI feedback',
        category: 'Navigation',
        keywords: 'history past sessions archive logs',
        icon: History,
        perform: () => goTo('history'),
      },
      {
        id: 'nav-settings',
        label: 'Preferences & AI Models',
        description: 'Configure Gemini / Groq keys, models, voice, and telemetry',
        category: 'Navigation',
        keywords: 'settings preferences api keys gemini groq models',
        icon: Settings,
        perform: () => goTo('settings'),
      },
      {
        id: 'nav-profile',
        label: 'Candidate Profile',
        description: 'Edit target role, skills, resume summary, and cloud sync',
        category: 'Navigation',
        keywords: 'profile candidate account resume sync',
        icon: UserCircle2,
        perform: () => goTo('profile'),
      },
    ];

    if (
      currentSession &&
      (currentSession.status === 'in_progress' ||
        currentSession.status === 'paused')
    ) {
      items.unshift({
        id: 'nav-interview',
        label: 'Return to Live Interview',
        description: `${currentSession.config.mode} • ${currentSession.config.targetRole}`,
        category: 'Navigation',
        keywords: 'live interview active studio resume room',
        icon: Video,
        perform: () => goTo('interview'),
      });

      items.push({
        id: 'session-pause-resume',
        label:
          currentSession.status === 'paused'
            ? 'Resume Active Interview'
            : 'Pause Active Interview',
        description:
          currentSession.status === 'paused'
            ? 'Continue the paused session timer and AI conversation'
            : 'Pause the active session timer without ending the interview',
        category: 'Session & Audio',
        keywords: 'pause resume timer session interview',
        icon: currentSession.status === 'paused' ? Play : Pause,
        perform: () => {
          if (currentSession.status === 'paused') {
            resumeSession();
          } else {
            pauseSession();
          }
          onClose();
        },
      });
    }

    if (currentSession?.scorecard) {
      items.splice(1, 0, {
        id: 'nav-report',
        label: 'Latest Session Scorecard',
        description: 'Inspect AI evaluation rubric and strengths/gaps',
        category: 'Navigation',
        keywords: 'report scorecard feedback rubric grades',
        icon: Award,
        perform: () => goTo('report'),
      });
    }

    items.push(
      {
        id: 'quick-dsa',
        label: 'Launch DSA & Coding Mock',
        description: 'Open Mock Studio pre-configured for Coding & Algorithms',
        category: 'Quick Start',
        keywords: 'dsa coding algorithms mock leetcode',
        icon: Sparkles,
        perform: () => {
          setSetupDraftMode('coding');
          goTo('setup');
        },
      },
      {
        id: 'quick-system-design',
        label: 'Launch System Design Mock',
        description: 'Open Mock Studio pre-configured for Architecture & Scale',
        category: 'Quick Start',
        keywords: 'system design architecture scalability distributed',
        icon: Sparkles,
        perform: () => {
          setSetupDraftMode('system_design');
          goTo('setup');
        },
      },
      {
        id: 'quick-behavioral',
        label: 'Launch Behavioral / HR Mock',
        description: 'Open Mock Studio pre-configured for STAR leadership rounds',
        category: 'Quick Start',
        keywords: 'behavioral hr star leadership',
        icon: Sparkles,
        perform: () => {
          setSetupDraftMode('behavioral');
          goTo('setup');
        },
      },
      {
        id: 'toggle-voice',
        label: autoSpeakResponse
          ? 'Mute AI Voice Auto-Speak'
          : 'Enable AI Voice Auto-Speak',
        description: autoSpeakResponse
          ? 'Currently speaking AI interviewer responses aloud'
          : 'Currently muted; click to enable spoken AI responses',
        category: 'Preferences',
        keywords: 'voice audio speak tts mute sound',
        icon: autoSpeakResponse ? VolumeX : Volume2,
        perform: () => {
          updateSettings({ autoSpeakResponse: !autoSpeakResponse });
          onClose();
        },
      },
      {
        id: 'toggle-hud',
        label: showTelemetryOverlay
          ? 'Hide Live Telemetry HUD'
          : 'Show Live Telemetry HUD',
        description: 'Toggle webcam posture & speech delivery overlay metrics',
        category: 'Preferences',
        keywords: 'telemetry hud webcam posture metrics overlay',
        icon: Activity,
        perform: () => {
          updateSettings({ showTelemetryOverlay: !showTelemetryOverlay });
          onClose();
        },
      },
    );

    if (onOpenShortcuts) {
      items.push({
        id: 'open-shortcuts',
        label: 'Keyboard Shortcuts Reference',
        description: 'View workspace hotkeys and status-bar controls',
        category: 'Preferences',
        shortcut: 'Ctrl+/',
        keywords: 'shortcuts hotkeys keys help',
        icon: Keyboard,
        perform: () => {
          onClose();
          onOpenShortcuts();
        },
      });
    }

    return items;
  }, [
    autoSpeakResponse,
    currentSession,
    onClose,
    onOpenShortcuts,
    pauseSession,
    resumeSession,
    setActiveTab,
    setSetupDraftMode,
    showTelemetryOverlay,
    updateSettings,
  ]);

  const filteredCommands = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return commands;
    return commands.filter(
      (item) =>
        item.label.toLowerCase().includes(trimmed) ||
        item.description.toLowerCase().includes(trimmed) ||
        item.category.toLowerCase().includes(trimmed) ||
        item.keywords.toLowerCase().includes(trimmed),
    );
  }, [commands, query]);

  const safeSelectedIndex =
    filteredCommands.length === 0
      ? 0
      : Math.min(selectedIndex, filteredCommands.length - 1);

  const handleClose = () => {
    setQuery('');
    setSelectedIndex(0);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filteredCommands.length > 0) {
        setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredCommands.length > 0) {
        setSelectedIndex(
          (prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length,
        );
      }
    } else if (e.key === 'Enter') {
      const selected = filteredCommands[safeSelectedIndex];
      if (selected) {
        e.preventDefault();
        setQuery('');
        setSelectedIndex(0);
        selected.perform();
      }
    }
  };

  const isPointOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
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
    <dialog
      ref={dialogRef}
      aria-labelledby="command-palette-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onClose={() => {
        if (open) handleClose();
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isPointOutsideDialog(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isPointOutsideDialog(e)) {
          handleClose();
        }
        pressedOutsideRef.current = false;
      }}
      className="m-auto w-[min(92vw,36rem)] max-h-[78vh] rounded-2xl border border-gray-800 bg-gray-900 text-gray-100 shadow-2xl p-0 overflow-hidden backdrop:bg-slate-950/50 backdrop:backdrop-blur-xs"
    >
      <div onKeyDown={handleKeyDown} className="flex flex-col max-h-[78vh]">
        <h2 id="command-palette-title" className="sr-only">
          Command Palette
        </h2>

        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-800 bg-gray-950/60">
          <Search className="w-4 h-4 text-gray-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Jump to workspace, launch a mock, or toggle settings..."
            aria-label="Search commands and workspace views"
            className="flex-1 bg-transparent text-sm text-gray-100 placeholder:text-gray-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close command palette"
            className="p-1 rounded-lg text-gray-400 hover:text-gray-100 hover:bg-gray-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filtered Results */}
        <div
          role="listbox"
          aria-label="Available commands"
          className="flex-1 overflow-y-auto p-2 space-y-1"
        >
          {filteredCommands.length === 0 ? (
            <div className="py-10 px-4 text-center">
              <Info className="w-6 h-6 text-gray-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-200">
                No matching commands
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Try searching for &ldquo;Dashboard&rdquo;, &ldquo;DSA&rdquo;,
                &ldquo;History&rdquo;, or &ldquo;Voice&rdquo;.
              </p>
            </div>
          ) : (
            filteredCommands.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === safeSelectedIndex;
              const isCurrentRoute =
                (item.id === 'nav-dashboard' && activeTab === 'dashboard') ||
                (item.id === 'nav-core-cs' && activeTab === 'core_cs') ||
                (item.id === 'nav-setup' && activeTab === 'setup') ||
                (item.id === 'nav-history' && activeTab === 'history') ||
                (item.id === 'nav-settings' && activeTab === 'settings') ||
                (item.id === 'nav-profile' && activeTab === 'profile') ||
                (item.id === 'nav-interview' && activeTab === 'interview') ||
                (item.id === 'nav-report' && activeTab === 'report');

              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    setQuery('');
                    setSelectedIndex(0);
                    item.perform();
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600/12 border border-blue-500/35 text-gray-100'
                      : 'border border-transparent hover:bg-gray-800/60 text-gray-300'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-500/40'
                        : 'bg-gray-800/80 text-gray-400 border-gray-700/60'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-gray-100 truncate">
                        {item.label}
                      </span>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-800 text-gray-400 shrink-0">
                        {item.category}
                      </span>
                      {isCurrentRoute && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 shrink-0">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-400 truncate mt-0.5">
                      {item.description}
                    </p>
                  </div>
                  {item.shortcut && (
                    <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-gray-800 border border-gray-700 rounded text-gray-300 shrink-0">
                      {item.shortcut}
                    </kbd>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hint */}
        <div className="px-4 py-2 border-t border-gray-800 bg-gray-950/70 flex items-center justify-between text-[11px] text-gray-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1 py-0.5 font-mono text-[10px] bg-gray-800 border border-gray-700 rounded">
                ↑↓
              </kbd>
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1 py-0.5 font-mono text-[10px] bg-gray-800 border border-gray-700 rounded">
                ↵
              </kbd>
              Select
            </span>
          </div>
          <span className="inline-flex items-center gap-1">
            <kbd className="px-1 py-0.5 font-mono text-[10px] bg-gray-800 border border-gray-700 rounded">
              Esc
            </kbd>
            Close
          </span>
        </div>
      </div>
    </dialog>
  );
};
