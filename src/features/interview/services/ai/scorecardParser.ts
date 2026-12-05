import type { Scorecard, StarBreakdown, TelemetrySummary } from '../../../../shared/types/interview';
import { generateId } from '../../../../shared/utils/id';

const VALID_RECOMMENDATIONS: Scorecard['recommendation'][] = [
  'Strong Hire',
  'Hire',
  'Lean Hire',
  'Lean No Hire',
  'No Hire',
];

const clampScore = (val: unknown, fallback: number): number => {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  return Math.min(100, Math.max(0, Math.round(val)));
};

export function parseScorecardResponse(
  rawJson: string,
  sessionId: string,
  telemetrySummary: TelemetrySummary
): Scorecard {
  const cleaned = rawJson
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const parsed = JSON.parse(cleaned) as Record<string, unknown>;
  const rawCats = (parsed.categoryScores ?? {}) as Record<string, unknown>;

  const recommendation = VALID_RECOMMENDATIONS.includes(
    parsed.recommendation as Scorecard['recommendation']
  )
    ? (parsed.recommendation as Scorecard['recommendation'])
    : 'Lean Hire';

  return {
    id: generateId('eval'),
    sessionId,
    overallScore: clampScore(parsed.overallScore, 75),
    recommendation,
    summary:
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim()
        : 'Solid overall interview performance with clear communication.',
    categoryScores: {
      technicalAccuracy: clampScore(rawCats.technicalAccuracy, 75),
      problemSolving: clampScore(rawCats.problemSolving, 75),
      communication: clampScore(rawCats.communication, 80),
      starStructure: clampScore(rawCats.starStructure, 70),
      confidenceAndPresence: clampScore(rawCats.confidenceAndPresence, 75),
    },
    strengths: Array.isArray(parsed.strengths)
      ? parsed.strengths.filter((s): s is string => typeof s === 'string')
      : ['Good communication clarity', 'Quick to adapt'],
    areasForImprovement: Array.isArray(parsed.areasForImprovement)
      ? parsed.areasForImprovement.filter((a): a is string => typeof a === 'string')
      : ['Quantify results with metrics', 'Explore more edge cases'],
    starBreakdown: parsed.starBreakdown as StarBreakdown | undefined,
    telemetrySummary,
    timestamp: Date.now(),
  };
}
