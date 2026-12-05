import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  Cloud,
  CloudOff,
  Cpu,
  History,
  LayoutDashboard,
  LogOut,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  Sparkles,
  Terminal,
  UserCircle2,
  Video,
} from 'lucide-react';
import {
  getActiveSessionElapsedSeconds,
  useSessionStore,
} from '../../features/interview/store/sessionStore';
import { useHistoryStore } from '../../features/interview/store/historyStore';
import { useSettingsStore } from '../../features/settings/store/settingsStore';
import { useTelemetryStore } from '../../features/interview/store/telemetryStore';
import { useAuthStore } from '../../features/auth/store/authStore';
import { useProfileStore } from '../../features/profile/store/profileStore';
import { formatTimer } from '../../shared/utils/formatters';
import type { AppTab } from '../../shared/types/interview';
import { CommandPaletteModal } from './CommandPaletteModal';

interface HeaderNavItem {
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  liveDot?: boolean;
}

export const Header: React.FC = () => {
  const activeTab = useSessionStore((s) => s.activeTab);
  const setActiveTab = useSessionStore((s) => s.setActiveTab);
  const currentSession = useSessionStore((s) => s.currentSession);
  const pauseSession = useSessionStore((s) => s.pauseSession);
  const resumeSession = useSessionStore((s) => s.resumeSession);

  const activeProvider = useSettingsStore((s) => s.settings.activeProvider);
  const geminiModel = useSettingsStore((s) => s.settings.geminiModel);
  const groqModel = useSettingsStore((s) => s.settings.groqModel);

  const postureAlertActive = useTelemetryStore((s) => s.postureAlertActive);
  const syncStatus = useProfileStore((s) => s.syncStatus);
  const syncError = useProfileStore((s) => s.syncError);
  const historyError = useHistoryStore((s) => s.historyError);

  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);

  const [tickState, setTickState] = useState<{ sessionId: string; now: number }>(
    () => ({
      sessionId: currentSession?.id ?? '',
      now: Date.now(),
    }),
  );

  const [commandOpen, setCommandOpen] = useState(false);
  const [compactNavOpen, setCompactNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const compactNavRef = useRef<HTMLDivElement>(null);
  const compactNavTriggerRef = useRef<HTMLButtonElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const notificationsTriggerRef = useRef<HTMLButtonElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const userMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const userMenuPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!currentSession || currentSession.status !== 'in_progress') {
      return;
    }

    const interval = window.setInterval(() => {
      setTickState({
        sessionId: currentSession.id,
        now: Date.now(),
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [currentSession]);

  const effectiveNow =
    currentSession && tickState.sessionId === currentSession.id
      ? tickState.now
      : undefined;
  const elapsedSeconds = getActiveSessionElapsedSeconds(
    currentSession,
    effectiveNow,
  );

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        const target = e.target as HTMLElement | null;
        if (target?.closest('.monaco-editor')) {
          return;
        }
        e.preventDefault();
        setUserMenuOpen(false);
        setNotificationsOpen(false);
        setCompactNavOpen(false);
        setCommandOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  // Dismiss open popovers/menus on click outside or Escape
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        compactNavOpen &&
        compactNavRef.current &&
        !compactNavRef.current.contains(target)
      ) {
        setCompactNavOpen(false);
      }
      if (
        notificationsOpen &&
        notificationsRef.current &&
        !notificationsRef.current.contains(target)
      ) {
        setNotificationsOpen(false);
      }
      if (
        userMenuOpen &&
        userMenuRef.current &&
        !userMenuRef.current.contains(target)
      ) {
        setUserMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (userMenuOpen) {
        e.preventDefault();
        setUserMenuOpen(false);
        userMenuTriggerRef.current?.focus();
      } else if (notificationsOpen) {
        e.preventDefault();
        setNotificationsOpen(false);
        notificationsTriggerRef.current?.focus();
      } else if (compactNavOpen) {
        e.preventDefault();
        setCompactNavOpen(false);
        compactNavTriggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [compactNavOpen, notificationsOpen, userMenuOpen]);

  const isSessionLive = currentSession?.status === 'in_progress';
  const isSessionPaused = currentSession?.status === 'paused';
  const hasActiveOrPausedSession = isSessionLive || isSessionPaused;
  const hasScorecard = Boolean(currentSession?.scorecard);

  const navItems = useMemo<HeaderNavItem[]>(() => {
    const items: HeaderNavItem[] = [
      {
        id: 'dashboard',
        label: 'Overview',
        shortLabel: 'Overview',
        icon: LayoutDashboard,
      },
      {
        id: 'core_cs',
        label: 'Core CS',
        shortLabel: 'Core CS',
        icon: BookOpenCheck,
      },
      {
        id: 'setup',
        label: 'Mock Studio',
        shortLabel: 'Mock',
        icon: Terminal,
      },
      {
        id: 'history',
        label: 'History',
        shortLabel: 'History',
        icon: History,
      },
    ];

    if (hasActiveOrPausedSession) {
      items.push({
        id: 'interview',
        label: 'Live Studio',
        shortLabel: 'Live',
        icon: Video,
        liveDot: true,
      });
    }

    if (hasScorecard) {
      items.push({
        id: 'report',
        label: 'Scorecard',
        shortLabel: 'Report',
        icon: Award,
      });
    }

    return items;
  }, [hasActiveOrPausedSession, hasScorecard]);

  const activeNavMeta = useMemo(() => {
    const matched = navItems.find((item) => item.id === activeTab);
    if (matched) return matched;
    if (activeTab === 'settings') {
      return {
        id: 'settings' as AppTab,
        label: 'Preferences',
        shortLabel: 'Settings',
        icon: Settings,
      };
    }
    if (activeTab === 'profile') {
      return {
        id: 'profile' as AppTab,
        label: 'Profile',
        shortLabel: 'Profile',
        icon: UserCircle2,
      };
    }
    return navItems[0];
  }, [activeTab, navItems]);

  const ActiveNavIcon = activeNavMeta.icon;

  const activeModelName =
    activeProvider === 'gemini' ? geminiModel : groqModel;
  const userDisplayName =
    user?.displayName || user?.email?.split('@')[0] || 'Candidate';
  const firstName = userDisplayName.split(' ')[0];
  const userInitial = userDisplayName.charAt(0).toUpperCase();

  const alertCount =
    (postureAlertActive ? 1 : 0) +
    (syncStatus === 'error' || Boolean(historyError) ? 1 : 0);

  const handleUserMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      userMenuPanelRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="menuitem"]',
      ) ?? [],
    );
    if (items.length === 0) return;

    const currentIndex = items.indexOf(
      document.activeElement as HTMLButtonElement,
    );

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(currentIndex + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1]?.focus();
    } else if (e.key === 'Tab') {
      setUserMenuOpen(false);
    }
  };

  return (
    <>
      <header className="relative z-30 h-12 shrink-0 flex items-center justify-between gap-2.5 px-3.5 lg:px-4 border-b border-gray-800/85 bg-gray-900/90 backdrop-blur-xl select-none">
        {/* Left Group: Brand + Horizontal Desktop Navigation + Compact Responsive Fallback */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            title="Prepmate AI — Go to Overview"
            className="flex items-center gap-2 text-left group cursor-pointer rounded-lg pr-1.5 py-1 hover:bg-gray-800/50 transition-colors shrink-0"
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-sm shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="hidden sm:flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-tight text-gray-100 leading-none">
                Prepmate
              </span>
              <span className="hidden 2xl:inline-flex text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-600/12 text-blue-500 border border-blue-500/25">
                Desktop
              </span>
            </div>
          </button>

          <span
            aria-hidden="true"
            className="h-4 w-px bg-gray-800 shrink-0 hidden sm:block"
          />

          {/* Desktop Horizontal Navigation (>= 1024px) */}
          <nav
            aria-label="Primary workspace navigation"
            className="hidden lg:flex items-center gap-0.5 min-w-0"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative h-8 px-2.5 rounded-lg text-xs inline-flex items-center gap-1.5 border transition-colors cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-blue-600/12 text-blue-500 border-blue-500/35 font-semibold shadow-xs'
                      : 'border-transparent text-gray-400 hover:text-gray-100 hover:bg-gray-800/70 font-medium'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden xl:inline">{item.label}</span>
                  <span className="xl:hidden">{item.shortLabel}</span>
                  {item.liveDot && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSessionPaused
                          ? 'bg-amber-400'
                          : 'bg-emerald-400 animate-pulse'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2.5 -bottom-[9px] h-[2px] rounded-full bg-blue-500"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Compact Fallback Nav Dropdown (< 1024px / half-screen windows) */}
          <div ref={compactNavRef} className="relative lg:hidden">
            <button
              ref={compactNavTriggerRef}
              type="button"
              aria-expanded={compactNavOpen}
              aria-controls="compact-workspace-nav"
              onClick={() => {
                setNotificationsOpen(false);
                setUserMenuOpen(false);
                setCompactNavOpen((prev) => !prev);
              }}
              className="h-8 px-2.5 rounded-lg border border-gray-800 bg-gray-950/70 hover:bg-gray-800/70 text-xs font-semibold text-gray-100 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ActiveNavIcon
                className="w-3.5 h-3.5 text-blue-500 shrink-0"
                aria-hidden="true"
              />
              <span className="truncate max-w-[110px]">
                {activeNavMeta.label}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-gray-400 transition-transform ${
                  compactNavOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {compactNavOpen && (
              <nav
                id="compact-workspace-nav"
                aria-label="Compact workspace navigation"
                className="absolute left-0 mt-1.5 w-52 rounded-xl border border-gray-800 bg-gray-900 shadow-2xl p-1.5 z-50 space-y-0.5"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => {
                        setActiveTab(item.id);
                        setCompactNavOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-blue-600/12 text-blue-500 font-semibold border border-blue-500/30'
                          : 'text-gray-300 hover:bg-gray-800/70 border border-transparent'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        {item.label}
                      </span>
                      {item.liveDot && (
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isSessionPaused
                              ? 'bg-amber-400'
                              : 'bg-emerald-400 animate-pulse'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
                <div className="h-px bg-gray-800 my-1" />
                <button
                  type="button"
                  aria-current={activeTab === 'settings' ? 'page' : undefined}
                  onClick={() => {
                    setActiveTab('settings');
                    setCompactNavOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                    activeTab === 'settings'
                      ? 'bg-blue-600/12 text-blue-500 font-semibold'
                      : 'text-gray-300 hover:bg-gray-800/70'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                  Preferences
                </button>
              </nav>
            )}
          </div>
        </div>

        {/* Center Zone: Live Interview Controls OR Desktop Command Bar */}
        <div className="flex-1 flex items-center justify-center min-w-0 max-w-md px-1">
          {currentSession && activeTab === 'interview' ? (
            <div className="h-8 flex items-center gap-2 sm:gap-2.5 pl-3 pr-1 rounded-full bg-gray-800/75 border border-gray-700/75 shadow-xs">
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isSessionPaused
                      ? 'bg-amber-400'
                      : 'bg-emerald-400 animate-pulse'
                  }`}
                />
                <span className="text-[10px] font-bold tracking-wider uppercase text-gray-300">
                  {isSessionPaused ? 'Paused' : 'Live'}
                </span>
              </div>

              <span className="hidden md:inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-900 border border-gray-800 text-gray-300 truncate max-w-[140px]">
                {currentSession.config.mode}
              </span>

              <span className="font-mono text-xs font-semibold tabular-nums text-gray-100">
                {formatTimer(elapsedSeconds)}
              </span>

              {isSessionLive && (
                <button
                  type="button"
                  onClick={pauseSession}
                  title="Pause Session Timer"
                  aria-label="Pause Session Timer"
                  className="p-1 rounded-full bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 border border-amber-500/30 transition-colors cursor-pointer"
                >
                  <Pause className="w-3 h-3" />
                </button>
              )}

              {isSessionPaused && (
                <button
                  type="button"
                  onClick={resumeSession}
                  title="Resume Session Timer"
                  aria-label="Resume Session Timer"
                  className="p-1 rounded-full bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30 transition-colors cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open command palette (Ctrl+K)"
              className="w-full max-w-[270px] h-8 px-2.5 rounded-lg border border-gray-800 bg-gray-950/75 hover:bg-gray-800/60 hover:border-gray-700/80 text-xs text-gray-400 flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Search className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                <span className="truncate hidden sm:inline">
                  Jump or run action...
                </span>
                <span className="truncate sm:hidden">Search...</span>
              </span>
              <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-medium text-gray-400 bg-gray-900 border border-gray-800 rounded shrink-0">
                Ctrl K
              </kbd>
            </button>
          )}
        </div>

        {/* Right Group: Quick Actions, Live Return, Alerts, AI Engine, Settings, User */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Compact Search Icon when Live Interview Pill occupies center */}
          {currentSession && activeTab === 'interview' && (
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              title="Command Palette (Ctrl+K)"
              aria-label="Open command palette"
              className="h-8 w-8 rounded-lg border border-gray-800 bg-gray-950/70 hover:bg-gray-800 text-gray-400 hover:text-gray-100 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Inline Return to Live Session Pill when browsing other tabs */}
          {hasActiveOrPausedSession && activeTab !== 'interview' && (
            <button
              type="button"
              onClick={() => setActiveTab('interview')}
              title="Return to active interview"
              className="h-8 px-2.5 rounded-lg bg-emerald-500/12 border border-emerald-500/35 text-emerald-400 hover:bg-emerald-500/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isSessionPaused
                    ? 'bg-amber-400'
                    : 'bg-emerald-400 animate-pulse'
                }`}
              />
              <span className="hidden md:inline">Return Live</span>
              <span className="font-mono text-[11px] tabular-nums">
                {formatTimer(elapsedSeconds)}
              </span>
            </button>
          )}

          {/* Primary Action: New Mock (hidden during interview or when already in setup) */}
          {!hasActiveOrPausedSession && activeTab !== 'setup' && (
            <button
              type="button"
              onClick={() => setActiveTab('setup')}
              title="Configure a new mock interview"
              className="h-8 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs shadow-blue-500/20 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">New Mock</span>
            </button>
          )}

          {/* Posture Alert Quick Pill when actively alerted */}
          {postureAlertActive && (
            <div
              role="status"
              className="hidden xl:flex h-8 items-center gap-1.5 px-2.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-400 text-[11px] font-medium animate-pulse"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Posture Alert</span>
            </div>
          )}

          {/* AI Engine Quick Chip */}
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            title={`Active AI Engine: ${activeProvider.toUpperCase()} (${activeModelName})`}
            aria-label={`Active AI engine ${activeProvider} ${activeModelName}, open settings`}
            className="hidden xl:inline-flex h-8 items-center gap-1.5 px-2.5 rounded-lg bg-gray-950/75 hover:bg-gray-800/75 border border-gray-800 text-[11px] text-gray-300 transition-colors cursor-pointer"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            <Cpu className="w-3 h-3 text-gray-400 shrink-0" />
            <span className="font-semibold capitalize">{activeProvider}</span>
          </button>

          {/* Notifications / Status Alerts Popover */}
          <div ref={notificationsRef} className="relative">
            <button
              ref={notificationsTriggerRef}
              type="button"
              aria-expanded={notificationsOpen}
              aria-controls="workspace-notifications-popover"
              aria-label={
                alertCount > 0
                  ? `Workspace alerts (${alertCount} active)`
                  : 'Workspace alerts and system status'
              }
              title="System Status & Alerts"
              onClick={() => {
                setCompactNavOpen(false);
                setUserMenuOpen(false);
                setNotificationsOpen((prev) => !prev);
              }}
              className={`relative h-8 w-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                notificationsOpen
                  ? 'bg-blue-600/12 border-blue-500/35 text-blue-500'
                  : 'border-gray-800 bg-gray-950/70 hover:bg-gray-800 text-gray-400 hover:text-gray-100'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              {alertCount > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ring-2 ring-gray-900 ${
                    postureAlertActive ? 'bg-amber-400' : 'bg-red-500'
                  }`}
                />
              )}
            </button>

            {notificationsOpen && (
              <div
                id="workspace-notifications-popover"
                role="region"
                aria-label="Workspace alerts and system status"
                className="absolute right-0 mt-1.5 w-72 rounded-xl border border-gray-800 bg-gray-900 shadow-2xl p-3 z-50 space-y-2.5"
              >
                <div className="flex items-center justify-between border-b border-gray-800 pb-2">
                  <span className="text-xs font-semibold text-gray-100">
                    Workspace Status
                  </span>
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-800 text-gray-400">
                    {alertCount === 0 ? 'All Nominal' : `${alertCount} Alert`}
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  {/* Posture telemetry status */}
                  <div className="flex items-start gap-2.5 p-2 rounded-lg bg-gray-950/70 border border-gray-800/80">
                    {postureAlertActive ? (
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="font-medium text-gray-100">
                        {postureAlertActive
                          ? 'Posture Alert Triggered'
                          : 'Delivery & Posture Telemetry'}
                      </p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {postureAlertActive
                          ? 'Recenter your posture or camera framing during this session.'
                          : 'No active posture or framing alerts detected.'}
                      </p>
                    </div>
                  </div>

                  {/* Cloud sync status */}
                  <div className="flex items-start gap-2.5 p-2 rounded-lg bg-gray-950/70 border border-gray-800/80">
                    {syncStatus === 'error' || historyError ? (
                      <CloudOff className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    ) : (
                      <Cloud className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="font-medium text-gray-100">
                        {syncStatus === 'error' || historyError
                          ? 'Cloud Sync Attention Needed'
                          : syncStatus === 'local_only'
                            ? 'Local Storage Mode'
                            : 'Cloud Sync Connected'}
                      </p>
                      <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                        {syncError ||
                          historyError ||
                          `Provider: ${activeProvider.toUpperCase()} (${activeModelName})`}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsOpen(false);
                      setActiveTab('profile');
                    }}
                    className="flex-1 h-7 rounded-lg border border-gray-800 bg-gray-950 hover:bg-gray-800 text-[11px] font-medium text-gray-200 transition-colors cursor-pointer"
                  >
                    Open Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsOpen(false);
                      setActiveTab('settings');
                    }}
                    className="flex-1 h-7 rounded-lg border border-gray-800 bg-gray-950 hover:bg-gray-800 text-[11px] font-medium text-gray-200 transition-colors cursor-pointer"
                  >
                    Preferences
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Settings Button */}
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            title="Settings & AI Models"
            aria-label="Settings & AI Models"
            aria-current={activeTab === 'settings' ? 'page' : undefined}
            className={`h-8 w-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-blue-600/12 border-blue-500/35 text-blue-500'
                : 'border-gray-800 bg-gray-950/70 hover:bg-gray-800 text-gray-400 hover:text-gray-100'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
          </button>

          {/* User Account Dropdown */}
          {user && (
            <div ref={userMenuRef} className="relative">
              <button
                ref={userMenuTriggerRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                aria-controls="user-account-menu"
                onClick={() => {
                  setCompactNavOpen(false);
                  setNotificationsOpen(false);
                  setUserMenuOpen((prev) => !prev);
                }}
                className={`h-8 flex items-center gap-1.5 pl-1 pr-2 rounded-lg border transition-colors cursor-pointer ${
                  userMenuOpen || activeTab === 'profile'
                    ? 'bg-blue-600/12 border-blue-500/35 text-gray-100'
                    : 'border-gray-800 bg-gray-950/70 hover:bg-gray-800/80 text-gray-300'
                }`}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={userDisplayName}
                    className="w-6 h-6 rounded-md object-cover border border-gray-700"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-md bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-[11px] font-bold text-white">
                    {userInitial}
                  </div>
                )}
                <span className="hidden md:inline text-xs font-medium text-gray-200 max-w-[84px] truncate">
                  {firstName}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-gray-400 transition-transform ${
                    userMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {userMenuOpen && (
                <div
                  id="user-account-menu"
                  ref={userMenuPanelRef}
                  role="menu"
                  aria-label="Account actions"
                  onKeyDown={handleUserMenuKeyDown}
                  className="absolute right-0 mt-1.5 w-60 rounded-xl bg-gray-900 border border-gray-800 shadow-2xl py-1.5 z-50"
                >
                  <div className="px-3.5 py-2 border-b border-gray-800/80">
                    <p className="text-xs font-semibold text-gray-100 truncate">
                      {userDisplayName}
                    </p>
                    <p className="text-[11px] text-gray-400 truncate mt-0.5">
                      {user.email || 'Signed in account'}
                    </p>
                  </div>

                  <div className="py-1 px-1.5 space-y-0.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('profile');
                        setUserMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-gray-300 hover:text-gray-100 hover:bg-gray-800/70 transition-colors cursor-pointer text-left"
                    >
                      <UserCircle2 className="w-3.5 h-3.5 text-indigo-400" />
                      Candidate Profile
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('settings');
                        setUserMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-gray-300 hover:text-gray-100 hover:bg-gray-800/70 transition-colors cursor-pointer text-left"
                    >
                      <Settings className="w-3.5 h-3.5 text-gray-400" />
                      Preferences & Models
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setCommandOpen(true);
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-gray-300 hover:text-gray-100 hover:bg-gray-800/70 transition-colors cursor-pointer text-left"
                    >
                      <span className="flex items-center gap-2.5">
                        <Search className="w-3.5 h-3.5 text-gray-400" />
                        Command Palette
                      </span>
                      <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-gray-400">
                        Ctrl+K
                      </kbd>
                    </button>
                  </div>

                  <div className="h-px bg-gray-800 my-1" />

                  <div className="px-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        void signOut();
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      <CommandPaletteModal
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
      />
    </>
  );
};
