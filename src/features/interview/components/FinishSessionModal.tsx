import React, { useEffect } from 'react';
import { Square, Loader2, ArrowRight } from 'lucide-react';

interface FinishSessionModalProps {
  open: boolean;
  targetRole?: string;
  messageCount: number;
  hasCode: boolean;
  isFinishing: boolean;
  finishError: string | null;
  onClose: () => void;
  onConfirm: () => void;
  onEndWithoutScorecard: () => void;
}

export const FinishSessionModal: React.FC<FinishSessionModalProps> = ({
  open,
  targetRole,
  messageCount,
  hasCode,
  isFinishing,
  finishError,
  onClose,
  onConfirm,
  onEndWithoutScorecard,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isFinishing) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isFinishing, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="finish-modal-title"
      aria-describedby="finish-modal-description"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isFinishing) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fadeIn"
    >
      <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6 space-y-5">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-500/30 grid place-items-center text-red-400 shrink-0">
            <Square className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h3 id="finish-modal-title" className="text-base font-bold text-white tracking-tight">
              Complete &amp; Submit Interview?
            </h3>
            <p id="finish-modal-description" className="text-xs text-gray-400 mt-0.5">
              Your conversation and code will be evaluated by the AI.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-gray-950 border border-gray-800 space-y-2.5 text-xs text-gray-300 font-mono">
          <div className="flex items-center justify-between">
            <span className="text-gray-400">Role:</span>
            <span className="text-white font-semibold">{targetRole}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-400">Total Exchanges:</span>
            <span className="text-blue-400 font-bold tabular-nums">{messageCount}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-400">Code Submitted:</span>
            <span className={hasCode ? 'text-emerald-400' : 'text-amber-400'}>
              {hasCode ? 'Yes (Included in review)' : 'None'}
            </span>
          </div>
        </div>

        {finishError && (
          <div
            role="alert"
            className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-300"
          >
            {finishError}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isFinishing}
            className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-medium transition cursor-pointer disabled:opacity-50"
          >
            Continue Interview
          </button>
          {finishError && (
            <button
              type="button"
              onClick={onEndWithoutScorecard}
              disabled={isFinishing}
              className="px-4 py-2 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20 text-xs font-medium transition cursor-pointer disabled:opacity-50"
            >
              End without scorecard
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            disabled={isFinishing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold shadow-md shadow-red-600/25 transition cursor-pointer disabled:opacity-50"
          >
            {isFinishing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Analyzing Performance...</span>
              </>
            ) : (
              <>
                <span>Generate Scorecard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
