import React from 'react';
import {
  Code,
  Layers,
  Users,
  Columns,
  Maximize2,
  MessageSquare,
  PanelTopClose,
  PanelTopOpen,
  Square,
} from 'lucide-react';
import type { InterviewConfig } from '../../../shared/types/interview';

export type LayoutMode = 'split' | 'workspace' | 'dialogue';
export type WorkspaceMode = 'coding' | 'behavioral' | 'system_design';

interface StudioHeaderProps {
  config?: InterviewConfig;
  isAIStreaming: boolean;
  isSpeaking: boolean;
  isListening: boolean;
  activeWorkspaceMode: WorkspaceMode | null;
  layoutMode: LayoutMode;
  compactVideo: boolean;
  onSelectWorkspaceTab: (mode: WorkspaceMode) => void;
  onChangeLayoutMode: (mode: LayoutMode) => void;
  onToggleCompactVideo: () => void;
  onRequestFinish: () => void;
}

const WORKSPACE_TABS = [
  { id: 'coding' as const, label: 'Code Sandbox', Icon: Code },
  { id: 'system_design' as const, label: 'System Design', Icon: Layers },
  { id: 'behavioral' as const, label: 'STAR Guide', Icon: Users },
];

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  config,
  isAIStreaming,
  isSpeaking,
  isListening,
  activeWorkspaceMode,
  layoutMode,
  compactVideo,
  onSelectWorkspaceTab,
  onChangeLayoutMode,
  onToggleCompactVideo,
  onRequestFinish,
}) => {
  const status = isAIStreaming
    ? {
        label: 'Thinking',
        dot: 'bg-amber-400',
        text: 'text-amber-300',
        bg: 'bg-amber-500/10 border-amber-500/30',
        pulse: true,
      }
    : isSpeaking
      ? {
          label: 'Speaking',
          dot: 'bg-emerald-400',
          text: 'text-emerald-300',
          bg: 'bg-emerald-500/10 border-emerald-500/30',
          pulse: true,
        }
      : isListening
        ? {
            label: 'Listening',
            dot: 'bg-red-400',
            text: 'text-red-300',
            bg: 'bg-red-500/10 border-red-500/30',
            pulse: true,
          }
        : {
            label: 'Ready',
            dot: 'bg-gray-500',
            text: 'text-gray-400',
            bg: 'bg-gray-800/60 border-gray-700',
            pulse: false,
          };

  return (
    <header className="shrink-0 flex items-center justify-between gap-4 bg-gray-900/80 backdrop-blur border border-gray-800 rounded-2xl px-4 py-2.5 shadow-lg shadow-black/20 select-none">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-xs sm:text-sm text-white truncate tracking-tight">
            {config?.targetRole}
            <span className="text-gray-500 font-normal"> @ </span>
            {config?.targetCompany}
          </span>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase shrink-0">
            {config?.candidateLevel}
          </span>
        </div>

        <div className="h-4 w-px bg-gray-800 hidden sm:block shrink-0" />

        <div
          aria-live="polite"
          className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium shrink-0 ${status.bg} ${status.text}`}
        >
          <span className="relative flex w-2 h-2">
            {status.pulse && (
              <span
                className={`absolute inline-flex w-full h-full rounded-full opacity-75 animate-ping ${status.dot}`}
              />
            )}
            <span className={`relative inline-flex w-2 h-2 rounded-full ${status.dot}`} />
          </span>
          <span>{status.label}</span>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Interview workspace mode"
        className="flex items-center gap-1 bg-gray-950/90 p-1 rounded-xl border border-gray-800"
      >
        {WORKSPACE_TABS.map(({ id, label, Icon }) => {
          const isActive = activeWorkspaceMode === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectWorkspaceTab(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center bg-gray-950/90 p-0.5 rounded-xl border border-gray-800">
          <button
            type="button"
            onClick={() => onChangeLayoutMode('split')}
            aria-label="Split view layout"
            aria-pressed={layoutMode === 'split'}
            title="Split View (Dialogue & Workspace)"
            className={`p-1.5 rounded-lg transition cursor-pointer ${
              layoutMode === 'split' ? 'bg-gray-800 text-blue-400' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeLayoutMode('workspace')}
            aria-label="Focus workspace layout"
            aria-pressed={layoutMode === 'workspace'}
            title="Focus Workspace (Maximized editor / whiteboard)"
            className={`p-1.5 rounded-lg transition cursor-pointer ${
              layoutMode === 'workspace'
                ? 'bg-gray-800 text-blue-400'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeLayoutMode('dialogue')}
            aria-label="Focus dialogue layout"
            aria-pressed={layoutMode === 'dialogue'}
            title="Focus Dialogue (Interview Conversation Stage)"
            className={`p-1.5 rounded-lg transition cursor-pointer ${
              layoutMode === 'dialogue'
                ? 'bg-gray-800 text-blue-400'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleCompactVideo}
          aria-label={compactVideo ? 'Expand video stage' : 'Collapse video stage'}
          aria-pressed={compactVideo}
          title={compactVideo ? 'Expand video stage' : 'Dock video into compact bar'}
          className="p-2 rounded-xl bg-gray-800/80 hover:bg-gray-700 border border-gray-700 text-gray-300 transition cursor-pointer"
        >
          {compactVideo ? (
            <PanelTopOpen className="w-3.5 h-3.5 text-blue-400" />
          ) : (
            <PanelTopClose className="w-3.5 h-3.5" />
          )}
        </button>

        <div className="h-4 w-px bg-gray-800 hidden sm:block" />

        <button
          type="button"
          onClick={onRequestFinish}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600/90 hover:bg-red-500 text-white text-xs font-semibold transition shadow-sm shadow-red-600/20 active:scale-95 cursor-pointer"
        >
          <Square className="w-3 h-3 fill-white" />
          <span className="hidden sm:inline">End Session</span>
        </button>
      </div>
    </header>
  );
};
