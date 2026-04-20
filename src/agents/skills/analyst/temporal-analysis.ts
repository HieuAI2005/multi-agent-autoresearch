/**
 * Temporal / Time-Series Analysis Skill
 *
 * Analyzes research evolution over time:
 * - Paradigm shifts
 * - Emerging vs declining approaches
 * - Research momentum
 */

import { agentChat } from "../../lib/claude.ts";
import { config } from "../../../config.ts";
import type { Finding, Insight } from "../../../types.ts";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface TemporalAnalysis {
  timeline: TimelineEvent[];
  paradigmShifts: ParadigmShift[];
  risingApproaches: TrendApproach[];
  decliningApproaches: TrendApproach[];
  stableConcepts: TrendApproach[];
  momentumScore: number;       // 0-1, how fast field is moving
  noveltyScore: number;       // 0-1, how novel recent research is
  summary: string;
}

export interface TimelineEvent {
  year: number;
  milestone: string;
  significance: "major" | "minor";
  description: string;
}

export interface ParadigmShift {
  from: string;
  to: string;
  year: number;
  trigger: string;
  impact: "revolutionary" | "incremental" | "marginal";
}

export interface TrendApproach {
  name: string;
  direction: "rising" | "stable" | "declining";
  evidence: string;
  confidence: number;          // 0-1
  firstAppearance?: number;    // year
  peakYear?: number;
}

// ─── Prompt Templates ─────────────────────────────────────────────────────────

const TEMPORAL_ANALYSIS_PROMPT = `Bạn là Senior Research Analyst — chuyên phân tích evolution của research fields theo thời gian.

Nhiệm vụ: Phân tích research evolution của topic sau.

Research findings (${"{n}"} sources):
${"{findingsText}"}

Phân tích:

1. TIMELINE: Các milestones quan trọng theo năm
   - Paradigm shifts (major changes in approach)
   - Breakthrough papers/techniques
   - Key discoveries

2. PARADIGM SHIFTS: Tìm shifts từ old paradigm → new paradigm
   - Điều gì thay đổi?
   - Năm nào xảy ra?
   - Điều gì trigger shift?

3. TRENDS: Rising / Declining / Stable
   - Rising: emerging approaches, hot topics
   - Declining: outdated methods, abandoned approaches
   - Stable: fundamental concepts still relevant

4. MOMENTUM: Field đang accelerate hay saturating?
   - Có nhiều papers mới không?
   - Có breakthrough tiềm năng không?
   - Field đang competitive hay niche?

5. NOVELTY: Recent research có novel contribution không?

Trả về JSON:
{{
  "timeline": [
    {{ "year": 2017, "milestone": "Transformer architecture introduced", "significance": "major", "description": "..." }}
  ],
  "paradigmShifts": [
    {{ "from": "LSTM/GRU", "to": "Transformer", "year": 2017, "trigger": "Attention Is All You Need paper", "impact": "revolutionary" }}
  ],
  "risingApproaches": [
    {{ "name": "LLM fine-tuning", "direction": "rising", "evidence": "exponential growth in papers", "confidence": 0.85 }}
  ],
  "decliningApproaches": [
    {{ "name": "Feature engineering", "direction": "declining", "evidence": "replaced by deep learning", "confidence": 0.80 }}
  ],
  "stableConcepts": [
    {{ "name": "Cross-validation", "direction": "stable", "evidence": "still standard practice", "confidence": 0.90 }}
  ],
  "momentumScore": 0.0-1.0,
  "noveltyScore": 0.0-1.0,
  "summary": "2-3 sentence overview"
}}`;

// ─── Core Function ────────────────────────────────────────────────────────────

/**
 * Analyze temporal patterns in research findings
 */
export async function analyzeResearchTemporal(
  findings: Finding[],
  insights: Insight[] = [],
): Promise<TemporalAnalysis> {
  const findingsText = findings
    .map((f, i) => {
      const year = (f.metadata?.year as number | undefined) ?? new Date().getFullYear();
      return `Source ${i + 1} [${year}]: ${f.title}\n  Summary: ${f.summary ?? f.content.slice(0, 200)}`;
    })
    .join("\n\n");

  const insightsText = insights.length > 0
    ? `\n\nInsights:\n${insights.map((i) => `- ${i.type}: ${i.summary}`).join("\n")}`
    : "";

  const response = await agentChat(
    [{
      role: "user",
      content: TEMPORAL_ANALYSIS_PROMPT
        .replace("${", "{")
        .replace("\"{", "{")
        .replace("}\"", "}")
        .replace("{n}", String(findings.length))
        .replace("${findingsText}", findingsText + insightsText),
    }],
    "Bạn là Senior Research Analyst. Phân tích research evolution theo thời gian. Be specific about years and shifts.",
    config.models.analyst,
    4096,
  );

  return parseTemporalResponse(response.content);
}

/**
 * Analyze a single paper's temporal context
 */
export function extractYearFromFinding(finding: Finding): number | null {
  // Check metadata first
  const metaYear = (finding.metadata?.year as number | undefined);
  if (metaYear) return metaYear;

  // Try to extract from title or content
  const text = `${finding.title} ${finding.content}`.slice(0, 500);
  const yearMatch = text.match(/\b(19\d{2}|20\d{2})\b/);
  if (yearMatch) {
    const year = parseInt(yearMatch[1]!, 10);
    if (year >= 1990 && year <= new Date().getFullYear() + 1) {
      return year;
    }
  }

  return null;
}

/**
 * Compute basic temporal statistics from findings
 */
export function computeTemporalStats(findings: Finding[]): {
  yearRange: { min: number; max: number };
  distribution: Record<number, number>;
  recentRatio: number;         // fraction from last 2 years
  noveltyRatio: number;        // fraction with no citations
  avgAge: number;              // average years since publication
} {
  const years = findings
    .map(extractYearFromFinding)
    .filter((y): y is number => y !== null);

  const currentYear = new Date().getFullYear();

  if (years.length === 0) {
    return {
      yearRange: { min: currentYear, max: currentYear },
      distribution: { [currentYear]: findings.length },
      recentRatio: 1,
      noveltyRatio: 1,
      avgAge: 0,
    };
  }

  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);

  // Year distribution
  const distribution: Record<number, number> = {};
  for (const y of years) {
    distribution[y] = (distribution[y] ?? 0) + 1;
  }

  // Recent ratio (last 2 years)
  const recentYears = years.filter((y) => y >= currentYear - 1).length;
  const recentRatio = recentYears / years.length;

  // Novelty ratio (no citations in metadata)
  const noveltyRatio = findings.filter((f) => {
    const citations = (f.metadata?.citations as number | undefined) ?? 0;
    return citations === 0;
  }).length / findings.length;

  // Average age
  const avgAge = years.reduce((sum, y) => sum + (currentYear - y), 0) / years.length;

  return {
    yearRange: { min: minYear, max: maxYear },
    distribution,
    recentRatio,
    noveltyRatio,
    avgAge: Math.round(avgAge),
  };
}

/**
 * Parse LLM temporal response
 */
function parseTemporalResponse(content: string): TemporalAnalysis {
  try {
    const match = content.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);

      const risingApproaches: TrendApproach[] = (parsed.risingApproaches ?? []).map((a: any) => ({
        name: a.name ?? "Unknown",
        direction: "rising" as const,
        evidence: a.evidence ?? "",
        confidence: typeof a.confidence === "number" ? a.confidence : 0.5,
      }));

      const decliningApproaches: TrendApproach[] = (parsed.decliningApproaches ?? []).map((a: any) => ({
        name: a.name ?? "Unknown",
        direction: "declining" as const,
        evidence: a.evidence ?? "",
        confidence: typeof a.confidence === "number" ? a.confidence : 0.5,
      }));

      const stableConcepts: TrendApproach[] = (parsed.stableConcepts ?? []).map((a: any) => ({
        name: a.name ?? "Unknown",
        direction: "stable" as const,
        evidence: a.evidence ?? "",
        confidence: typeof a.confidence === "number" ? a.confidence : 0.5,
      }));

      return {
        timeline: Array.isArray(parsed.timeline) ? parsed.timeline : [],
        paradigmShifts: Array.isArray(parsed.paradigmShifts) ? parsed.paradigmShifts : [],
        risingApproaches,
        decliningApproaches,
        stableConcepts,
        momentumScore: typeof parsed.momentumScore === "number" ? parsed.momentumScore : 0.5,
        noveltyScore: typeof parsed.noveltyScore === "number" ? parsed.noveltyScore : 0.5,
        summary: parsed.summary ?? "",
      };
    }
  } catch {}

  return {
    timeline: [],
    paradigmShifts: [],
    risingApproaches: [],
    decliningApproaches: [],
    stableConcepts: [],
    momentumScore: 0.5,
    noveltyScore: 0.5,
    summary: "Temporal analysis parse failed",
  };
}
