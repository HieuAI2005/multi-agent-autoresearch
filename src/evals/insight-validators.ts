import type { Finding, Insight, InsightSession } from "../types.ts";
import type { Issue, ReviewResult } from "../agents/reviewer.ts";

export interface DeterministicInsightChecks {
  findingsCount: number;
  insightsCount: number;
  citationMismatchCount: number;
  missingEvidenceCount: number;
  lowSupportHighConfidenceCount: number;
  genericInsightCount: number;
  multiSourceInsightRate: number;
  evidenceRefCoverage: number;
  citationMismatchRate: number;
  genericInsightRate: number;
}

export interface DeterministicReviewSummary {
  issues: Issue[];
  metrics: DeterministicInsightChecks;
  approved: boolean;
  scorePenalty: number;
}

const GENERIC_TERMS = [
  "important",
  "useful",
  "significant",
  "beneficial",
  "powerful",
  "promising",
  "effective",
];

function buildMetrics(findings: Finding[], insights: Insight[]): DeterministicInsightChecks {
  const findingIds = new Set(findings.map((f) => f.id));

  const citationMismatchCount = insights.filter((insight) =>
    insight.evidenceRefs.some((ref) => !findingIds.has(ref)),
  ).length;

  const missingEvidenceCount = insights.filter((insight) => insight.evidenceRefs.length === 0).length;

  const lowSupportHighConfidenceCount = insights.filter((insight) =>
    insight.confidence >= 0.8 && insight.evidenceRefs.length < 2,
  ).length;

  const genericInsightCount = insights.filter((insight) =>
    GENERIC_TERMS.some((term) => insight.title.toLowerCase().includes(term)),
  ).length;

  const multiSourceInsightRate = insights.length === 0
    ? 0
    : insights.filter((insight) => insight.evidenceRefs.length >= 2).length / insights.length;

  const evidenceRefCoverage = insights.length === 0
    ? 0
    : insights.filter((insight) => insight.evidenceRefs.length > 0).length / insights.length;

  const citationMismatchRate = insights.length === 0 ? 0 : citationMismatchCount / insights.length;
  const genericInsightRate = insights.length === 0 ? 0 : genericInsightCount / insights.length;

  return {
    findingsCount: findings.length,
    insightsCount: insights.length,
    citationMismatchCount,
    missingEvidenceCount,
    lowSupportHighConfidenceCount,
    genericInsightCount,
    multiSourceInsightRate,
    evidenceRefCoverage,
    citationMismatchRate,
    genericInsightRate,
  };
}

export function runDeterministicInsightChecks(
  insightsSession: InsightSession,
  findings: Finding[],
): DeterministicReviewSummary {
  const insights = insightsSession.insights;
  const metrics = buildMetrics(findings, insights);
  const issues: Issue[] = [];

  if (metrics.citationMismatchCount > 0) {
    issues.push({
      severity: "critical",
      type: "citation",
      description: `${metrics.citationMismatchCount} insight(s) cite finding IDs that do not exist in the current session.`,
      location: "insights.evidenceRefs",
      recommendation: "Validate evidenceRefs against session findings before approval.",
    });
  }

  if (metrics.missingEvidenceCount > 0) {
    issues.push({
      severity: "major",
      type: "citation",
      description: `${metrics.missingEvidenceCount} insight(s) have no evidence references.`,
      location: "insights.evidenceRefs",
      recommendation: "Require at least one evidence reference per insight and prefer two or more.",
    });
  }

  if (metrics.lowSupportHighConfidenceCount > 0) {
    issues.push({
      severity: "major",
      type: "logical",
      description: `${metrics.lowSupportHighConfidenceCount} insight(s) have high confidence despite weak evidence support.`,
      location: "insights.confidence",
      recommendation: "Lower confidence for single-source insights or gather additional evidence.",
    });
  }

  if (metrics.genericInsightCount > 0) {
    issues.push({
      severity: "minor",
      type: "style",
      description: `${metrics.genericInsightCount} insight title(s) look generic and may not deliver enough analytical value.`,
      location: "insights.title",
      recommendation: "Rewrite titles to express the concrete mechanism, condition, or contradiction.",
    });
  }

  let scorePenalty = 0;
  scorePenalty += metrics.citationMismatchCount * 20;
  scorePenalty += metrics.missingEvidenceCount * 10;
  scorePenalty += metrics.lowSupportHighConfidenceCount * 10;
  scorePenalty += metrics.genericInsightCount * 5;

  const approved = metrics.citationMismatchCount === 0 && metrics.missingEvidenceCount === 0;

  return {
    issues,
    metrics,
    approved,
    scorePenalty,
  };
}

export function mergeDeterministicReview(
  llmReview: ReviewResult,
  deterministic: DeterministicReviewSummary,
): ReviewResult {
  const mergedIssues = [...deterministic.issues, ...llmReview.issues];
  const score = Math.max(0, llmReview.score - deterministic.scorePenalty);
  const approved = llmReview.approved && deterministic.approved && score >= 60;

  const deterministicClaim = {
    claim: "Deterministic structural validation",
    verified: deterministic.approved,
    evidence: JSON.stringify(deterministic.metrics),
    confidence: 0.95,
  };

  const deterministicSummary = [
    `Deterministic checks: refs=${deterministic.metrics.evidenceRefCoverage.toFixed(2)}`,
    `multi_source=${deterministic.metrics.multiSourceInsightRate.toFixed(2)}`,
    `citation_mismatch=${deterministic.metrics.citationMismatchRate.toFixed(2)}`,
    `generic=${deterministic.metrics.genericInsightRate.toFixed(2)}`,
  ].join(" | ");

  return {
    ...llmReview,
    approved,
    score,
    issues: mergedIssues,
    verifiedClaims: [...llmReview.verifiedClaims, deterministicClaim],
    overallFeedback: llmReview.overallFeedback
      ? `${llmReview.overallFeedback}\n\n${deterministicSummary}`
      : deterministicSummary,
  };
}
