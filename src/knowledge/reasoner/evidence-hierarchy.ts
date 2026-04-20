/**
 * Evidence Hierarchy — Reasoner Knowledge Base
 *
 * Defines evidence quality levels for adjusting confidence scores.
 * Higher-quality evidence = higher confidence multiplier.
 */

export interface EvidenceLevel {
  level: number;       // 1 (highest) to 8 (lowest)
  name: string;
  description: string;
  weight: number;      // multiplier applied to base confidence
  symbol: string;
  example: string;
}

export const EVIDENCE_HIERARCHY: EvidenceLevel[] = [
  {
    level: 1,
    name: "Systematic Review + Meta-analysis",
    description: "Comprehensive review of ALL available evidence using rigorous methodology. Statistical synthesis across multiple studies.",
    weight: 1.0,
    symbol: "★",
    example: "Cochrane review of 50+ RCTs on a specific intervention",
  },
  {
    level: 2,
    name: "Randomized Controlled Trial (RCT)",
    description: "Experimental study with random assignment to treatment/control groups. Gold standard for causal inference.",
    weight: 0.95,
    symbol: "★★",
    example: "Double-blind RCT with 1000+ participants",
  },
  {
    level: 3,
    name: "Prospective Cohort Study",
    description: "Follows groups over time, comparing exposed vs unexposed. Good for incidence and risk factors.",
    weight: 0.85,
    symbol: "★★",
    example: "Framingham Heart Study tracking cardiovascular outcomes",
  },
  {
    level: 4,
    name: "Case-Control Study",
    description: "Retrospective comparison of cases (with outcome) vs controls (without). Good for rare outcomes.",
    weight: 0.75,
    symbol: "★",
    example: "Comparing lung cancer patients vs controls for smoking history",
  },
  {
    level: 5,
    name: "Cross-sectional Study",
    description: "Snapshot at one point in time. Shows prevalence, not causality.",
    weight: 0.65,
    symbol: "★",
    example: "Survey of current AI tool usage among developers",
  },
  {
    level: 6,
    name: "Case Report / Case Series",
    description: "Detailed report of one or a few patients. High anecdotal value, low generalizability.",
    weight: 0.50,
    symbol: "☆",
    example: "First documented case of a new disease variant",
  },
  {
    level: 7,
    name: "Expert Opinion / Editorial",
    description: "Subjective assessment by experts. Valuable for context, weak for evidence.",
    weight: 0.30,
    symbol: "–",
    example: "Nature commentary on future of AI safety",
  },
  {
    level: 8,
    name: "Anecdote / Preprint / Unverified",
    description: "Unverified claims, anecdotes, or preprints not yet peer-reviewed.",
    weight: 0.15,
    symbol: "–",
    example: "Unreviewed arXiv preprint, social media claim",
  },
];

/**
 * Get evidence weight for a source type
 */
export function getEvidenceWeight(sourceType: string): number {
  const lower = sourceType.toLowerCase();
  if (lower.includes("meta-analysis") || lower.includes("systematic review")) return 1.0;
  if (lower.includes("rct") || lower.includes("randomized")) return 0.95;
  if (lower.includes("cohort")) return 0.85;
  if (lower.includes("case-control")) return 0.75;
  if (lower.includes("cross-sectional")) return 0.65;
  if (lower.includes("case report") || lower.includes("case series")) return 0.50;
  if (lower.includes("preprint") || lower.includes("arxiv")) return 0.15;
  if (lower.includes("opinion") || lower.includes("editorial") || lower.includes("commentary")) return 0.30;
  return 0.5; // default for unknown
}

/**
 * Adjust confidence using evidence hierarchy
 */
export function adjustConfidenceForEvidence(
  baseConfidence: number,
  sourceType: string,
): { adjusted: number; weight: number; level: EvidenceLevel } {
  const weight = getEvidenceWeight(sourceType);
  const adjusted = Math.min(1, baseConfidence * weight);
  const level = EVIDENCE_HIERARCHY.find((e) => e.weight === weight) ?? EVIDENCE_HIERARCHY[EVIDENCE_HIERARCHY.length - 1]!;
  return { adjusted, weight, level };
}
