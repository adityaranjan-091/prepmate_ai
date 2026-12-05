import React, { useState } from 'react';
import {
  Code,
  Users,
  Layers,
  Award,
  Upload,
  Sparkles,
  FileText,
  Building,
  Briefcase,
  Play,
  Mic,
  Camera,
  Check,
  AlertCircle,
  Clock,
  Sliders,
} from 'lucide-react';
import { useSessionStore } from '../store/sessionStore';
import { useSettingsStore } from '../../settings/store/settingsStore';
import { useProfileStore } from '../../profile/store/profileStore';
import type {
  CandidateLevel,
  InterviewConfig,
  InterviewMode,
} from '../../../shared/types/interview';
import { resumeParserService, type ParsedResume } from '../services/resumeParser';
import { DSA_PROBLEMS } from '../data/dsaProblems';

export const InterviewSetupView: React.FC = () => {
  const setupDraftMode = useSessionStore((s) => s.setupDraftMode);
  const startSession = useSessionStore((s) => s.startSession);
  const setActiveTab = useSessionStore((s) => s.setActiveTab);

  const settings = useSettingsStore((s) => s.settings);
  const aiService = useSettingsStore((s) => s.aiService);

  const profile = useProfileStore((s) => s.profile);
  const getSynthesizedResumeText = useProfileStore((s) => s.getSynthesizedResumeText);

  const [mode, setMode] = useState<InterviewMode>(setupDraftMode);
  const [targetRole, setTargetRole] = useState(profile.targetRole || 'Senior Software Engineer');
  const [targetCompany, setTargetCompany] = useState(
    profile.targetCompany ? profile.targetCompany.split(',')[0].trim() : 'Google'
  );
  const [candidateLevel, setCandidateLevel] = useState<CandidateLevel>(
    profile.targetLevel || 'senior'
  );
  const [resumeText, setResumeText] = useState('');
  const [parsedResume, setParsedResume] = useState<ParsedResume | null>(null);
  const [jobDescription, setJobDescription] = useState('');
  const [dsaProblemId, setDsaProblemId] = useState('two-sum');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [isExtractingFile, setIsExtractingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const handleResumeChange = (text: string) => {
    setResumeText(text);
    setFileError(null);
    if (text.trim().length > 40) {
      setParsedResume(resumeParserService.parseText(text));
    } else {
      setParsedResume(null);
    }
  };

  const handleAutofillFromProfile = () => {
    if (profile.targetRole) setTargetRole(profile.targetRole);
    if (profile.targetCompany) setTargetCompany(profile.targetCompany.split(',')[0].trim());
    if (profile.targetLevel) setCandidateLevel(profile.targetLevel);
    const synthResume = getSynthesizedResumeText();
    if (synthResume) handleResumeChange(synthResume);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsExtractingFile(true);
    setFileError(null);
    try {
      const content = await resumeParserService.extractTextFromFile(file);
      handleResumeChange(content);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Failed to extract text from file.');
    } finally {
      setIsExtractingFile(false);
    }
  };

  const handleLaunch = () => {
    const config: InterviewConfig = {
      mode,
      targetRole: targetRole.trim() || 'Software Engineer',
      targetCompany: targetCompany.trim() || 'Top Tech',
      candidateLevel,
      resumeText: resumeText.trim() || undefined,
      jobDescription: jobDescription.trim() || undefined,
      dsaProblemId: mode === 'coding' ? dsaProblemId : undefined,
      provider: settings.activeProvider,
      model:
        settings.activeProvider === 'groq' ? settings.groqModel : settings.geminiModel,
      voiceEnabled,
      videoEnabled,
      durationMinutes,
    };

    startSession(config);
  };

  const popularCompanies = [
    'Google',
    'Meta',
    'Amazon',
    'Microsoft',
    'Netflix',
    'Apple',
    'Stripe',
    'Uber',
    'OpenAI',
  ];

  const tracks = [
    { id: 'coding' as const, label: 'Coding & DSA', icon: Code, desc: 'Monaco editor + test suite' },
    { id: 'behavioral' as const, label: 'Behavioral', icon: Users, desc: 'STAR method & leadership' },
    { id: 'system_design' as const, label: 'System Design', icon: Layers, desc: 'Architecture whiteboard' },
    { id: 'full_mock' as const, label: 'Full Loop', icon: Award, desc: 'Mixed technical & behavioral' },
  ];

  const selectedTrackLabel = tracks.find((t) => t.id === mode)?.label ?? 'Coding & DSA';
  const selectedProblem = DSA_PROBLEMS.find((p) => p.id === dsaProblemId);
  const isMissingApiKey =
    (settings.activeProvider === 'gemini' && !aiService.getGeminiApiKey()) ||
    (settings.activeProvider === 'groq' && !aiService.getGroqApiKey());

  return (
    <div className="setup-page flex-1 overflow-y-auto px-6 py-5 lg:px-8 lg:py-6 select-none">
      <div className="mx-auto max-w-[1380px] space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-gray-800/80">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/20 text-[11px] font-semibold uppercase tracking-wider text-blue-400">
                <Sliders className="w-3 h-3" />
                Session Studio
              </span>
            </div>
            <h1 className="text-2xl lg:text-[26px] font-bold text-white tracking-tight">
              Configure Your Mock Interview
            </h1>
            <p className="text-sm text-gray-400 max-w-2xl">
              Calibrate company expectations, choose your assessment track, and ground the session
              with your resume and target job description.
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-blue-950/40 via-indigo-950/30 to-purple-950/20 border border-blue-500/30 shadow-sm shrink-0 xl:max-w-[390px]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-semibold text-white flex items-center gap-1.5 truncate">
                  <span className="text-gray-400 font-normal">Profile:</span>
                  <span className="text-blue-300 truncate">{profile.fullName || 'Not set'}</span>
                </h4>
                <p className="text-[11px] text-gray-400 truncate">
                  {profile.targetRole || 'Role'} • {profile.experience.length} Exp •{' '}
                  {profile.education.length} Edu
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAutofillFromProfile}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition shadow-sm cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Autofill</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            {/* Section 01: Track Selection */}
            <section className="p-5 rounded-2xl bg-gray-900/40 border border-gray-800/80 space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-gray-800 text-gray-300 border border-gray-700/70">
                  01
                </span>
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-300">
                  Assessment Track
                </label>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                {tracks.map((track) => {
                  const Icon = track.icon;
                  const isSelected = mode === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => setMode(track.id)}
                      className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'bg-blue-600/15 border-blue-500 shadow-lg shadow-blue-500/10'
                          : 'bg-gray-900/70 border-gray-800 hover:border-gray-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-3 w-full">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                            isSelected
                              ? 'bg-blue-500/15 border-blue-500/30 text-blue-400'
                              : 'bg-gray-800/80 border-gray-700/60 text-gray-400'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-blue-400" />}
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-white">{track.label}</h3>
                        <p className="text-[11px] text-gray-400 mt-0.5 leading-snug">{track.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {mode === 'coding' && (
                <div className="pt-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                      <Code className="w-3.5 h-3.5 text-blue-400" />
                      <span>Coding Problem ({DSA_PROBLEMS.length} Curated)</span>
                    </label>
                    {selectedProblem && (
                      <span className="text-[11px] text-gray-400">
                        Selected: <strong className="text-gray-200">{selectedProblem.title}</strong>
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
                    {DSA_PROBLEMS.map((prob) => (
                      <button
                        key={prob.id}
                        type="button"
                        onClick={() => setDsaProblemId(prob.id)}
                        className={`text-left p-3 rounded-xl border cursor-pointer transition flex items-center justify-between gap-2 ${
                          dsaProblemId === prob.id
                            ? 'bg-blue-600/15 border-blue-500 text-white'
                            : 'bg-gray-900/80 border-gray-800 text-gray-300 hover:border-gray-700'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{prob.title}</p>
                          <p className="text-[10px] text-gray-500 truncate mt-0.5">
                            {prob.category}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                            prob.difficulty === 'Easy'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : prob.difficulty === 'Medium'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-red-500/10 text-red-400 border border-red-500/20'
                          }`}
                        >
                          {prob.difficulty}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Section 02: Target Calibration */}
            <section className="p-5 rounded-2xl bg-gray-900/40 border border-gray-800/80 space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-gray-800 text-gray-300 border border-gray-700/70">
                  02
                </span>
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-300">
                  Company &amp; Role Calibration
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <label className="text-xs font-medium text-gray-400 flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-gray-400" />
                    <span>Target Company</span>
                  </label>
                  <input
                    type="text"
                    value={targetCompany}
                    onChange={(e) => setTargetCompany(e.target.value)}
                    placeholder="e.g. Google, Amazon, OpenAI"
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/40 transition"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {popularCompanies.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setTargetCompany(c)}
                        className={`text-[11px] px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                          targetCompany === c
                            ? 'bg-blue-600/20 text-blue-300 border-blue-500/40 font-medium'
                            : 'bg-gray-900/80 text-gray-400 border-gray-800 hover:border-gray-700 hover:text-white'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-xs font-medium text-gray-400 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-gray-400" />
                    <span>Target Role &amp; Seniority</span>
                  </label>
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Senior Software Engineer"
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/40 transition"
                  />
                  <div className="grid grid-cols-4 gap-2 pt-0.5">
                    {(
                      [
                        { id: 'entry', label: 'Entry' },
                        { id: 'mid', label: 'Mid' },
                        { id: 'senior', label: 'Senior' },
                        { id: 'staff_principal', label: 'Staff' },
                      ] as const
                    ).map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => setCandidateLevel(lvl.id)}
                        className={`text-xs py-1.5 rounded-lg border font-medium transition cursor-pointer ${
                          candidateLevel === lvl.id
                            ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/50'
                            : 'bg-gray-900/80 text-gray-400 border-gray-800 hover:border-gray-700 hover:text-white'
                        }`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Section 03: Resume & Job Description Context */}
            <section className="p-5 rounded-2xl bg-gray-900/40 border border-gray-800/80 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-gray-800 text-gray-300 border border-gray-700/70">
                    03
                  </span>
                  <label className="text-xs font-semibold uppercase tracking-wider text-gray-300 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-gray-400" />
                    <span>Resume &amp; Job Description (Optional)</span>
                  </label>
                </div>

                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800/80 hover:bg-gray-800 border border-gray-700/80 text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer transition">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isExtractingFile ? 'Extracting...' : 'Upload PDF / TXT / MD'}</span>
                  <input
                    type="file"
                    accept=".txt,.md,.pdf,application/pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {fileError && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                  <span>{fileError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-gray-400 block">
                    Resume Summary &amp; Key Projects
                  </label>
                  <textarea
                    value={resumeText}
                    onChange={(e) => handleResumeChange(e.target.value)}
                    rows={4}
                    placeholder="Paste your resume summary, tech stack, and key projects..."
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl p-3.5 text-xs text-gray-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/40 font-mono leading-relaxed resize-none transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-gray-400 block">
                    Target Job Description
                  </label>
                  <textarea
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    rows={4}
                    placeholder="Paste role requirements or team focus areas to tailor questions..."
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl p-3.5 text-xs text-gray-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/40 font-mono leading-relaxed resize-none transition"
                  />
                </div>
              </div>

              {parsedResume && parsedResume.detectedSkills.length > 0 && (
                <div className="p-4 rounded-xl bg-blue-950/20 border border-blue-900/40 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-blue-400 font-medium">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Resume Insights ({parsedResume.seniorityEstimate} Level)</span>
                    </div>
                    <span className="text-[11px] text-gray-400">
                      {parsedResume.detectedSkills.length} skills identified
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {parsedResume.detectedSkills.map((s) => (
                      <span
                        key={s}
                        className="text-[11px] px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-300 border border-blue-500/20"
                      >
                        {s}
                      </span>
                    ))}
                  </div>

                  {parsedResume.keyProjects.length > 0 && (
                    <div className="pt-2 text-xs text-gray-400 border-t border-blue-900/30">
                      <span className="font-semibold text-gray-300">Detected Highlight: </span>
                      {parsedResume.keyProjects[0]}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>

          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-5">
            <div className="p-5 rounded-2xl bg-gray-900/60 border border-gray-800 space-y-3.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Environment &amp; Devices
              </h2>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setVoiceEnabled(!voiceEnabled)}
                  className={`w-full text-left p-3.5 rounded-xl border cursor-pointer transition flex items-center justify-between gap-3 ${
                    voiceEnabled
                      ? 'bg-blue-600/10 border-blue-500/40 text-blue-400'
                      : 'bg-gray-900/80 border-gray-800 text-gray-500 hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        voiceEnabled ? 'bg-blue-500/15 text-blue-400' : 'bg-gray-800 text-gray-500'
                      }`}
                    >
                      <Mic className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">Voice &amp; Speech</p>
                      <p className="text-[11px] text-gray-400">
                        {voiceEnabled ? 'Hands-Free AI Voice' : 'Text Only'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md ${
                      voiceEnabled
                        ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        : 'bg-gray-800 text-gray-400'
                    }`}
                  >
                    {voiceEnabled ? 'On' : 'Off'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setVideoEnabled(!videoEnabled)}
                  className={`w-full text-left p-3.5 rounded-xl border cursor-pointer transition flex items-center justify-between gap-3 ${
                    videoEnabled
                      ? 'bg-indigo-600/10 border-indigo-500/40 text-indigo-400'
                      : 'bg-gray-900/80 border-gray-800 text-gray-500 hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        videoEnabled
                          ? 'bg-indigo-500/15 text-indigo-400'
                          : 'bg-gray-800 text-gray-500'
                      }`}
                    >
                      <Camera className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">Camera Telemetry</p>
                      <p className="text-[11px] text-gray-400">
                        {videoEnabled ? 'Eye Contact & Posture' : 'Disabled'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md ${
                      videoEnabled
                        ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                        : 'bg-gray-800 text-gray-400'
                    }`}
                  >
                    {videoEnabled ? 'On' : 'Off'}
                  </span>
                </button>

                <div className="p-3.5 rounded-xl border border-gray-800 bg-gray-900/80 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gray-800 flex items-center justify-center text-gray-400">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">Session Duration</p>
                      <p className="text-[11px] text-gray-400">{durationMinutes} Minutes</p>
                    </div>
                  </div>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="bg-gray-800 border border-gray-700 text-xs font-medium text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value={15}>15 min</option>
                    <option value={30}>30 min</option>
                    <option value={45}>45 min</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-gray-900/80 border border-gray-800 space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Session Blueprint
              </h2>

              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between py-1 border-b border-gray-800/80">
                  <dt className="text-gray-400">Track</dt>
                  <dd className="font-semibold text-white">{selectedTrackLabel}</dd>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-gray-800/80">
                  <dt className="text-gray-400">Company</dt>
                  <dd className="font-semibold text-white truncate max-w-[180px]">
                    {targetCompany || 'General'}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-gray-800/80">
                  <dt className="text-gray-400">Role</dt>
                  <dd className="font-semibold text-white truncate max-w-[180px]">
                    {targetRole || 'Software Engineer'}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-gray-800/80">
                  <dt className="text-gray-400">Resume / JD</dt>
                  <dd className="font-medium text-gray-300">
                    {resumeText.trim() || jobDescription.trim() ? 'Attached' : 'None'}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-1">
                  <dt className="text-gray-400">AI Engine</dt>
                  <dd className="font-mono text-[11px] text-blue-300 uppercase">
                    {settings.activeProvider}
                  </dd>
                </div>
              </dl>

              {isMissingApiKey && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2 text-xs text-amber-300">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                    <span>
                      {settings.activeProvider === 'gemini' ? 'Google Gemini' : 'Groq'} API key is
                      not configured.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className="underline font-semibold hover:text-white cursor-pointer block pl-6"
                  >
                    Configure in Settings &rarr;
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleLaunch}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm transition shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Launch Interview Room</span>
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
