import { create } from 'zustand';
import type { TelemetrySummary, VisionMetrics } from '../../../shared/types/interview';

interface TelemetryState {
  latestVisionMetrics: VisionMetrics | null;
  eyeContactSamples: number[];
  confidenceSamples: number[];
  postureAlertActive: boolean;
  totalVisionFrames: number;
  goodPostureFrames: number;
  detectedFillerWordsCount: number;

  updateVisionMetrics: (metrics: VisionMetrics) => void;
  addFillerWords: (count: number) => void;
  resetTelemetry: () => void;
  getTelemetrySummary: (totalSpeakingTimeSeconds: number, candidateWordCount: number) => TelemetrySummary;
}

export const useTelemetryStore = create<TelemetryState>((set, get) => ({
  latestVisionMetrics: null,
  eyeContactSamples: [],
  confidenceSamples: [],
  postureAlertActive: false,
  totalVisionFrames: 0,
  goodPostureFrames: 0,
  detectedFillerWordsCount: 0,

  updateVisionMetrics: (metrics) => {
    set((state) => ({
      latestVisionMetrics: metrics,
      eyeContactSamples: [...state.eyeContactSamples.slice(-119), metrics.eyeContactScore],
      confidenceSamples: [...state.confidenceSamples.slice(-119), metrics.confidenceScore],
      postureAlertActive: metrics.postureAlert,
      totalVisionFrames: state.totalVisionFrames + 1,
      goodPostureFrames: state.goodPostureFrames + (metrics.postureAlert ? 0 : 1),
    }));
  },

  addFillerWords: (count) =>
    set((state) => ({ detectedFillerWordsCount: state.detectedFillerWordsCount + count })),

  resetTelemetry: () =>
    set({
      latestVisionMetrics: null,
      eyeContactSamples: [],
      confidenceSamples: [],
      postureAlertActive: false,
      totalVisionFrames: 0,
      goodPostureFrames: 0,
      detectedFillerWordsCount: 0,
    }),

  getTelemetrySummary: (totalSpeakingTimeSeconds, candidateWordCount) => {
    const {
      eyeContactSamples,
      confidenceSamples,
      totalVisionFrames,
      goodPostureFrames,
      detectedFillerWordsCount,
    } = get();

    const average = (arr: number[], fallback: number): number =>
      arr.length > 0 ? Math.round(arr.reduce((sum, v) => sum + v, 0) / arr.length) : fallback;

    const goodPosturePercentage =
      totalVisionFrames > 0 ? Math.round((goodPostureFrames / totalVisionFrames) * 100) : 100;

    const safeSeconds = Math.max(0, Math.round(totalSpeakingTimeSeconds));
    const speakingPaceWpm =
      safeSeconds >= 10 && candidateWordCount > 0
        ? Math.round((candidateWordCount / safeSeconds) * 60)
        : 0;

    return {
      averageEyeContact: average(eyeContactSamples, 0),
      goodPosturePercentage,
      averageConfidence: average(confidenceSamples, 0),
      fillerWordCount: detectedFillerWordsCount,
      speakingPaceWpm,
      totalSpeakingTimeSeconds: safeSeconds,
    };
  },
}));
