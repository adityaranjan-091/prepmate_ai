import React, { useState, useEffect, useMemo } from 'react';
import {
  Save,
  Cpu,
  Volume2,
  Check,
  AlertCircle,
  Sparkles,
  Eye,
  EyeOff,
  Loader2,
  Sliders,
} from 'lucide-react';
import { useSettingsStore } from './store/settingsStore';
import type { AIProvider } from '../../shared/types/interview';
import type { AppSettings, InterviewerPersonality } from '../../shared/types/settings';
import { speechService } from '../interview/services/speechService';
import { AIService } from '../interview/services/ai/aiService';

export const SettingsView: React.FC = () => {
  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  const [draftOverrides, setDraftOverrides] = useState<Partial<AppSettings>>({});
  const form: AppSettings = useMemo(
    () => ({ ...settings, ...draftOverrides }),
    [settings, draftOverrides]
  );

  const [groqDiscoveryResult, setGroqDiscoveryResult] = useState<{
    apiKey: string;
    models: string[];
  }>({ apiKey: '', models: [] });

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => speechService.getVoices());
  const [savedAlert, setSavedAlert] = useState(false);
  const [showKey, setShowKey] = useState<Record<string, boolean>>({});
  const [testState, setTestState] = useState<
    Record<string, { status: 'idle' | 'testing' | 'success' | 'error'; message?: string }>
  >({});

  useEffect(() => {
    return speechService.subscribeVoices(setVoices);
  }, []);

  useEffect(() => {
    const trimmedKey = form.groqApiKey.trim();
    if (form.activeProvider !== 'groq' || !trimmedKey) return;

    let cancelled = false;
    const tempService = new AIService(form);
    tempService
      .listGroqModels(trimmedKey)
      .then((models) => {
        if (cancelled) return;
        setGroqDiscoveryResult({ apiKey: trimmedKey, models });
        if (models.length > 0 && !models.includes(form.groqModel)) {
          setDraftOverrides((prev) => ({ ...prev, groqModel: models[0] }));
        }
      })
      .catch(() => {
        if (!cancelled) setGroqDiscoveryResult({ apiKey: trimmedKey, models: [] });
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.activeProvider, form.groqApiKey]);

  const availableGroqModels =
    form.activeProvider === 'groq' &&
    groqDiscoveryResult.apiKey === form.groqApiKey.trim() &&
    form.groqApiKey.trim()
      ? groqDiscoveryResult.models
      : [];

  const patchForm = (patch: Partial<AppSettings>) => {
    setDraftOverrides((prev) => ({ ...prev, ...patch }));
  };

  const handleTestCloudProvider = async (provider: AIProvider) => {
    setTestState((prev) => ({ ...prev, [provider]: { status: 'testing' } }));
    const tempService = new AIService(form);
    const res = await tempService.testConnection(provider);
    setTestState((prev) => ({
      ...prev,
      [provider]: res.ok
        ? { status: 'success', message: res.message }
        : { status: 'error', message: res.message },
    }));
  };

  const handleSave = () => {
    updateSettings(form);
    setDraftOverrides({});
    setSavedAlert(true);
    setTimeout(() => setSavedAlert(false), 2500);
  };

  const providerLabels: Record<AIProvider, string> = {
    gemini: 'Google Gemini',
    groq: 'Groq (Llama 3.3)',
  };

  const personaLabels: Record<InterviewerPersonality, string> = {
    friendly: 'Friendly & Supportive',
    balanced: 'Balanced Tech',
    rigorous_faang: 'FAANG Bar Raiser',
    stress_test: 'Stress Test',
  };

  const activeModelDisplay =
    form.activeProvider === 'groq'
      ? form.groqModel || 'llama-3.3-70b-versatile'
      : form.geminiModel;

  return (
    <div className="flex-1 overflow-y-auto scroll-smooth px-6 py-7 lg:px-10 lg:py-8 select-none">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-800/80">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/20 text-[11px] font-semibold uppercase tracking-wider text-blue-400">
              <Sliders className="w-3 h-3" />
              <span>System Preferences</span>
            </div>
            <h1 className="text-2xl lg:text-[26px] font-bold text-white tracking-tight">
              Application Settings
            </h1>
            <p className="text-xs sm:text-sm text-gray-400">
              Configure Gemini &amp; Groq AI models, API keys, and voice/video preferences.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {savedAlert && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 font-medium">
                <Check className="w-3.5 h-3.5" />
                <span>Saved!</span>
              </span>
            )}
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-white text-xs font-semibold transition shadow-lg shadow-blue-600/25 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Settings</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            {/* Section 01: AI Provider */}
            <section className="p-6 rounded-2xl bg-gray-900/60 border border-gray-800 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-800/80">
                <div className="flex items-center gap-2.5">
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-gray-800 text-gray-300 border border-gray-700/70">
                    01
                  </span>
                  <Cpu className="w-4 h-4 text-blue-400" />
                  <h2 className="text-sm font-semibold text-white">
                    AI Engine &amp; Cloud Providers
                  </h2>
                </div>
                <span className="text-[11px] text-gray-400 font-mono">
                  Select your primary engine
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: 'gemini' as const, name: 'Google Gemini', desc: 'Fast, multimodal, free tier' },
                  { id: 'groq' as const, name: 'Groq (Llama 3.3)', desc: 'Ultra low-latency speech' },
                ].map((p) => {
                  const isActive = form.activeProvider === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => patchForm({ activeProvider: p.id })}
                      className={`text-left p-4 rounded-xl border cursor-pointer transition-all duration-150 flex flex-col justify-between ${
                        isActive
                          ? 'bg-blue-600/15 border-blue-500 text-white shadow-sm shadow-blue-500/10'
                          : 'bg-gray-950/90 border-gray-800 text-gray-400 hover:border-gray-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5 w-full">
                        <span className="text-xs font-semibold text-white">{p.name}</span>
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            isActive ? 'border-blue-400 bg-blue-500/20' : 'border-gray-700'
                          }`}
                        >
                          {isActive && <Check className="w-2.5 h-2.5 text-blue-400" />}
                        </div>
                      </div>
                      <p className="text-[11px] text-gray-500 leading-snug">{p.desc}</p>
                    </button>
                  );
                })}
              </div>

              {form.activeProvider === 'gemini' && (
                <div className="p-4 rounded-xl bg-gray-950/70 border border-gray-800/90 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-gray-300 flex items-center justify-between">
                        <span>Google Gemini API Key</span>
                        <a
                          href="https://aistudio.google.com/app/apikey"
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-blue-400 hover:underline"
                        >
                          Get free key &rarr;
                        </a>
                      </label>
                      <div className="relative flex items-center">
                        <input
                          type={showKey.gemini ? 'text' : 'password'}
                          value={form.geminiApiKey}
                          onChange={(e) => patchForm({ geminiApiKey: e.target.value })}
                          placeholder="AIzaSy..."
                          className="w-full bg-gray-900 border border-gray-800 rounded-xl pl-3.5 pr-10 py-2 text-xs text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 font-mono transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowKey((prev) => ({ ...prev, gemini: !prev.gemini }))}
                          className="absolute right-3 text-gray-400 hover:text-gray-200 cursor-pointer"
                          title={showKey.gemini ? 'Hide API Key' : 'Show API Key'}
                        >
                          {showKey.gemini ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-gray-300 block">Model</label>
                      <select
                        value={form.geminiModel}
                        onChange={(e) => patchForm({ geminiModel: e.target.value })}
                        className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                      >
                        <option value="gemini-1.5-flash">
                          Gemini 1.5 Flash (Recommended - Ultra Fast)
                        </option>
                        <option value="gemini-1.5-pro">Gemini 1.5 Pro (Deep Reasoning)</option>
                        <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
                        <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleTestCloudProvider('gemini')}
                      disabled={testState.gemini?.status === 'testing'}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-medium border border-gray-700 cursor-pointer disabled:opacity-50 transition"
                    >
                      {testState.gemini?.status === 'testing' ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" />
                          <span>Testing Gemini Key...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                          <span>Test Gemini Connection</span>
                        </>
                      )}
                    </button>

                    {testState.gemini?.status === 'success' && (
                      <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                        <Check className="w-3.5 h-3.5" />
                        <span>{testState.gemini.message}</span>
                      </span>
                    )}
                    {testState.gemini?.status === 'error' && (
                      <span className="flex items-center gap-1.5 text-xs text-red-400 font-medium">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{testState.gemini.message}</span>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {form.activeProvider === 'groq' && (
                <div className="p-4 rounded-xl bg-gray-950/70 border border-gray-800/90 space-y-4">
                  <div className="space-y-1.5 max-w-lg">
                    <label className="text-xs font-medium text-gray-300 block">Groq API Key</label>
                    <div className="relative flex items-center">
                      <input
                        type={showKey.groq ? 'text' : 'password'}
                        value={form.groqApiKey}
                        onChange={(e) => patchForm({ groqApiKey: e.target.value })}
                        placeholder="gsk_..."
                        className="w-full bg-gray-900 border border-gray-800 rounded-xl pl-3.5 pr-10 py-2 text-xs text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 font-mono transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((prev) => ({ ...prev, groq: !prev.groq }))}
                        className="absolute right-3 text-gray-400 hover:text-gray-200 cursor-pointer"
                      >
                        {showKey.groq ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 max-w-lg">
                    <label className="text-xs font-medium text-gray-300 block">Groq Model</label>
                    <select
                      value={
                        availableGroqModels.includes(form.groqModel)
                          ? form.groqModel
                          : availableGroqModels[0] || form.groqModel
                      }
                      onChange={(e) => patchForm({ groqModel: e.target.value })}
                      className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      {availableGroqModels.length > 0 ? (
                        availableGroqModels.map((model) => (
                          <option key={model} value={model}>
                            {model}
                          </option>
                        ))
                      ) : (
                        <option value={form.groqModel}>
                          {form.groqModel || 'Discover models by testing the API key'}
                        </option>
                      )}
                    </select>
                    <p className="text-[11px] text-gray-500">
                      Models are loaded automatically from this Groq API key. Any unavailable model
                      is skipped during use.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleTestCloudProvider('groq')}
                      disabled={testState.groq?.status === 'testing'}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-medium border border-gray-700 cursor-pointer disabled:opacity-50 transition"
                    >
                      {testState.groq?.status === 'testing' ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" />
                          <span>Testing Groq Key...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                          <span>Test Groq Connection</span>
                        </>
                      )}
                    </button>

                    {testState.groq?.status === 'success' && (
                      <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                        <Check className="w-3.5 h-3.5" />
                        <span>{testState.groq.message}</span>
                      </span>
                    )}
                    {testState.groq?.status === 'error' && (
                      <span className="flex items-center gap-1.5 text-xs text-red-400 font-medium">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{testState.groq.message}</span>
                      </span>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Section 02: Interviewer Persona */}
            <section className="p-6 rounded-2xl bg-gray-900/60 border border-gray-800 space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-gray-800/80">
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-gray-800 text-gray-300 border border-gray-700/70">
                  02
                </span>
                <Sparkles className="w-4 h-4 text-purple-400" />
                <h2 className="text-sm font-semibold text-white">Interviewer Persona &amp; Rigor</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {(
                  [
                    {
                      id: 'friendly',
                      title: 'Friendly & Supportive',
                      desc: 'Encouraging, helps calm nerves',
                    },
                    { id: 'balanced', title: 'Balanced Tech', desc: 'Standard professional bar' },
                    {
                      id: 'rigorous_faang',
                      title: 'FAANG Bar Raiser',
                      desc: 'Probes trade-offs & edge cases',
                    },
                    {
                      id: 'stress_test',
                      title: 'Stress Test',
                      desc: 'Fast-paced, challenges assumptions',
                    },
                  ] as const
                ).map((persona) => {
                  const isSelected = form.interviewerPersonality === persona.id;
                  return (
                    <button
                      key={persona.id}
                      type="button"
                      onClick={() => patchForm({ interviewerPersonality: persona.id })}
                      className={`text-left p-3.5 rounded-xl border cursor-pointer transition-all duration-150 flex flex-col justify-between ${
                        isSelected
                          ? 'bg-purple-600/15 border-purple-500 text-white shadow-sm shadow-purple-500/10'
                          : 'bg-gray-950/90 border-gray-800 text-gray-400 hover:border-gray-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1 w-full">
                        <p className="text-xs font-semibold text-white">{persona.title}</p>
                        {isSelected && <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-gray-500 leading-snug">{persona.desc}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Section 03: Voice & Telemetry Preferences */}
            <section className="p-6 rounded-2xl bg-gray-900/60 border border-gray-800 space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-gray-800/80">
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-gray-800 text-gray-300 border border-gray-700/70">
                  03
                </span>
                <Volume2 className="w-4 h-4 text-indigo-400" />
                <h2 className="text-sm font-semibold text-white">Voice &amp; Telemetry Settings</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-300 block">
                    Interviewer Voice
                  </label>
                  <select
                    value={form.ttsVoiceName}
                    onChange={(e) => patchForm({ ttsVoiceName: e.target.value })}
                    className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="">Default System Natural Voice</option>
                    {voices.map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-gray-300">Speech Rate</label>
                    <span className="text-xs font-mono font-semibold text-blue-400 tabular-nums">
                      {form.ttsRate}x
                    </span>
                  </div>
                  <div className="pt-1.5">
                    <input
                      type="range"
                      min="0.8"
                      max="1.4"
                      step="0.05"
                      value={form.ttsRate}
                      onChange={(e) => patchForm({ ttsRate: parseFloat(e.target.value) })}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] font-mono text-gray-500 mt-1">
                      <span>0.8x</span>
                      <span>1.0x</span>
                      <span>1.4x</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-gray-300">
                    Eye Contact Warning Threshold
                  </label>
                  <span className="text-xs font-mono font-semibold text-blue-400 tabular-nums">
                    {form.eyeContactThreshold}%
                  </span>
                </div>
                <input
                  type="range"
                  min="40"
                  max="90"
                  step="5"
                  value={form.eyeContactThreshold}
                  onChange={(e) => patchForm({ eyeContactThreshold: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <label className="flex items-start gap-3 p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 hover:border-gray-700 text-xs text-gray-300 cursor-pointer transition">
                  <input
                    type="checkbox"
                    checked={form.autoSpeakResponse}
                    onChange={(e) => patchForm({ autoSpeakResponse: e.target.checked })}
                    className="mt-0.5 rounded border-gray-700 bg-gray-900 text-blue-600 focus:ring-0 cursor-pointer"
                  />
                  <div>
                    <p className="font-semibold text-white">Speak interviewer responses</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Enable synthesized voice audio output
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3.5 rounded-xl bg-gray-950/80 border border-gray-800 hover:border-gray-700 text-xs text-gray-300 cursor-pointer transition">
                  <input
                    type="checkbox"
                    checked={form.handsFreeContinuousMode}
                    onChange={(e) => patchForm({ handsFreeContinuousMode: e.target.checked })}
                    className="mt-0.5 rounded border-gray-700 bg-gray-900 text-blue-600 focus:ring-0 cursor-pointer"
                  />
                  <div>
                    <p className="font-semibold text-white">Hands-free continuous mode</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Auto-listens after interviewer finishes speaking
                    </p>
                  </div>
                </label>
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-8">
            <div className="p-5 rounded-2xl bg-gray-900/80 border border-gray-800 space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Active Engine Blueprint
              </h2>

              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-gray-800/80">
                  <dt className="text-gray-400">Primary Provider</dt>
                  <dd className="font-semibold text-white">
                    {providerLabels[form.activeProvider] || form.activeProvider}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-gray-800/80">
                  <dt className="text-gray-400">Active Model</dt>
                  <dd className="font-mono text-[11px] text-blue-300 truncate max-w-[170px]">
                    {activeModelDisplay}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-gray-800/80">
                  <dt className="text-gray-400">Interviewer Bar</dt>
                  <dd className="font-semibold text-purple-300">
                    {personaLabels[form.interviewerPersonality] || form.interviewerPersonality}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <dt className="text-gray-400">Voice &amp; Pace</dt>
                  <dd className="font-mono text-[11px] text-gray-300 tabular-nums">
                    {form.autoSpeakResponse ? `On (${form.ttsRate}x)` : 'Muted'}
                  </dd>
                </div>
              </dl>

              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  onClick={handleSave}
                  className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-white text-xs font-semibold transition shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Settings</span>
                </button>

                {savedAlert && (
                  <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-400 font-medium">
                    <Check className="w-3.5 h-3.5" />
                    <span>All preferences saved!</span>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
