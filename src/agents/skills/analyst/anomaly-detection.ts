/**
 * Anomaly / Outlier Detection Skill
 *
 * Detects anomalies in research findings:
 * - Statistical outliers in claims
 * - Contradictory evidence
 * - Confidence score anomalies
 * - Suspicious patterns (p-hacking, cherry-picking)
 */

import type { Finding, Insight } from "../../../types.ts";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Anomaly {
  type: "outlier_claim" | "contradiction" | "confidence_anomaly" | "methodology_issue" | "suspicious_pattern";
  severity: "high" | "medium" | "low";
  description: string;
  location: string;               // finding ID or insight title
  evidence: string;              // what triggered the detection
  explanation: string;           // why this is anomalous
  suggestion?: string;           // how to address
}

export interface AnomalyReport {
  anomalies: Anomaly[];
  findingsAnalyzed: number;
  insightsAnalyzed: number;
  highSeverity: number;
  mediumSeverity: number;
  lowSeverity: number;
  recommendation: "review" | "caution" | "proceed";
  summary: string;
}

// ─── Statistical Outlier Detection ─────────────────────────────────────────────

/**
 * Detect statistical outliers in confidence scores
 */
export function detectConfidenceOutliers(findings: Finding[]): Anomaly[] {
  const confidences = findings.map((f) => f.confidence);
  if (confidences.length < 3) return [];

  const mean = confidences.reduce((a, b) => a + b, 0) / confidences.length;
  const variance = confidences.reduce((sum, c) => sum + (c - mean) ** 2, 0) / confidences.length;
  const stdDev = Math.sqrt(variance);

  if (stdDev === 0) return [];

  const threshold = 2; // 2 standard deviations

  return findings
    .filter((f) => Math.abs(f.confidence - mean) > threshold * stdDev)
    .map((f) => ({
      type: "confidence_anomaly" as const,
      severity: Math.abs(f.confidence - mean) > threshold * stdDev ? "high" : "medium",
      description: `Confidence score ${f.confidence.toFixed(2)} is ${Math.abs(f.confidence - mean) > threshold * stdDev ? "far" : "somewhat"} from mean ${mean.toFixed(2)}`,
      location: f.id,
      evidence: `Score: ${f.confidence.toFixed(2)}, Mean: ${mean.toFixed(2)}, StdDev: ${stdDev.toFixed(2)}`,
      explanation: `Finding "${f.title.slice(0, 50)}" has confidence ${f.confidence > mean ? "much higher" : "much lower"} than the average across all findings.`,
      suggestion: f.confidence > mean
        ? "Verify: is this claim truly more confident than others, or is it overstated?"
        : "Investigate: why is this claim less confident than the average?",
    }));
}

/**
 * Detect contradictory findings (same claim, opposite conclusions)
 */
export function detectContradictions(findings: Finding[]): Anomaly[] {
  const anomalies: Anomaly[] = [];

  for (let i = 0; i < findings.length; i++) {
    for (let j = i + 1; j < findings.length; j++) {
      const f1 = findings[i]!;
      const f2 = findings[j]!;

      // Skip if same source
      if (f1.sourceUrl && f2.sourceUrl && f1.sourceUrl === f2.sourceUrl) continue;

      // Check for contradictory keywords
      const contradictionPairs = [
        ["effective", "ineffective"],
        ["significant", "insignificant"],
        ["improves", "degrades"],
        ["better", "worse"],
        ["positive", "negative"],
        ["success", "fail"],
        ["high", "low"],
        ["increases", "decreases"],
        ["supports", "contradicts"],
        ["valid", "invalid"],
      ];

      const text1 = `${f1.title} ${f1.summary ?? ""}`.toLowerCase();
      const text2 = `${f2.title} ${f2.summary ?? ""}`.toLowerCase();

      for (const [pos, neg] of contradictionPairs) {
        const f1HasPos = text1.includes(pos) && !text1.includes(`not ${pos}`);
        const f1HasNeg = text1.includes(neg);
        const f2HasPos = text2.includes(pos) && !text2.includes(`not ${pos}`);
        const f2HasNeg = text2.includes(neg);

        // Contradiction: f1 says positive, f2 says negative (about similar topic)
        if (f1HasPos && f2HasNeg && similarTopic(f1.title, f2.title)) {
          anomalies.push({
            type: "contradiction",
            severity: "high",
            description: `Contradictory findings: one claims effectiveness, another claims ineffectiveness`,
            location: `${f1.id} vs ${f2.id}`,
            evidence: `"${f1.title.slice(0, 40)}" vs "${f2.title.slice(0, 40)}"`,
            explanation: `These two findings appear to reach opposite conclusions about similar topics.`,
            suggestion: "Investigate: different methodologies? Different contexts? Sample size differences?",
          });
        }
        if (f1HasNeg && f2HasPos && similarTopic(f1.title, f2.title)) {
          anomalies.push({
            type: "contradiction",
            severity: "high",
            description: `Contradictory findings: one claims ${neg}, another claims ${pos}`,
            location: `${f1.id} vs ${f2.id}`,
            evidence: `"${f1.title.slice(0, 40)}" vs "${f2.title.slice(0, 40)}"`,
            explanation: `These two findings appear to reach opposite conclusions about similar topics.`,
            suggestion: "Investigate: different methodologies? Different contexts? Sample size differences?",
          });
        }
      }
    }
  }

  return anomalies;
}

/**
 * Detect methodology issues in findings
 */
export function detectMethodologyIssues(findings: Finding[]): Anomaly[] {
  const anomalies: Anomaly[] = [];

  for (const f of findings) {
    const text = `${f.title} ${f.summary ?? ""} ${f.content}`.toLowerCase();

    // Large claims without methodology indicators
    const hasClaim = /claims?|demonstrates?|shows?|proves?|reveals?|suggests?/i.test(text);
    const hasMethod = /study|experiment|trial|analysis|benchmark|dataset|evaluation/i.test(text);

    if (hasClaim && !hasMethod && f.confidence > 0.8) {
      anomalies.push({
        type: "methodology_issue",
        severity: "medium",
        description: "High confidence claim without methodology indicators",
        location: f.id,
        evidence: `Confidence: ${f.confidence}, no methodology terms detected`,
        explanation: `"${f.title.slice(0, 50)}" makes a strong claim (confidence ${f.confidence}) but doesn't describe the methodology used to reach this conclusion.`,
        suggestion: "Request: what methodology was used? Sample size? Statistical tests?",
      });
    }

    // Very high confidence on single source
    const keyFindings = f.keyFindings ?? [];
    if (keyFindings.length === 0 && f.confidence > 0.85) {
      anomalies.push({
        type: "methodology_issue",
        severity: "low",
        description: "High confidence with no specific key findings cited",
        location: f.id,
        evidence: "No keyFindings array populated",
        explanation: `"${f.title.slice(0, 50)}" has high confidence but doesn't cite specific supporting evidence.`,
        suggestion: "Break down the claim into specific key findings with evidence.",
      });
    }

    // Suspicious language patterns
    const suspiciousPatterns = [
      { pattern: /breakthrough|revolutionary|game.?changer|paradigm.?shift/i, label: "hype language" },
      { pattern: /all|every|always|never|none|completely|universally/i, label: "absolute language" },
      { pattern: /without exception|invariably|incontrovertible|undeniable/i, label: "extreme certainty" },
    ];

    for (const { pattern, label } of suspiciousPatterns) {
      if (pattern.test(text) && f.confidence > 0.75) {
        anomalies.push({
          type: "suspicious_pattern",
          severity: "medium",
          description: `${label} with high confidence`,
          location: f.id,
          evidence: `Detected: ${label} in "${text.slice(0, 100)}"`,
          explanation: `This finding uses ${label} but has confidence ${f.confidence} — such absolute claims often overstate the evidence.`,
          suggestion: `Moderate language: use "often", "in many cases", "typically" instead of absolute terms.`,
        });
        break; // One issue per finding max for suspicious patterns
      }
    }
  }

  return anomalies;
}

/**
 * Detect anomalies in insights
 */
export function detectInsightAnomalies(insights: Insight[]): Anomaly[] {
  const anomalies: Anomaly[] = [];

  for (const insight of insights) {
    // Insight citing very few sources but with high confidence
    if (insight.confidence > 0.8 && insight.evidenceRefs.length < 2) {
      anomalies.push({
        type: "confidence_anomaly",
        severity: "medium",
        description: "High confidence insight citing few sources",
        location: insight.id,
        evidence: `Confidence: ${insight.confidence}, Sources cited: ${insight.evidenceRefs.length}`,
        explanation: `Insight "${insight.title.slice(0, 50)}" claims high confidence (${insight.confidence}) but only cites ${insight.evidenceRefs.length} source(s). Multiple sources generally provide stronger evidence.`,
        suggestion: "Look for additional supporting evidence, or moderate the confidence score.",
      });
    }

    // Gap-type insights with very high confidence
    if (insight.type === "gap" && insight.confidence > 0.85) {
      anomalies.push({
        type: "confidence_anomaly",
        severity: "low",
        description: "Gap-type insight with unusually high confidence",
        location: insight.id,
        evidence: `Type: gap, Confidence: ${insight.confidence}`,
        explanation: `Gap insights identify things that ARE NOT known. High confidence about what's unknown is somewhat paradoxical — by definition, we don't have evidence about gaps.`,
        suggestion: "Consider lowering confidence for gap insights to reflect the speculative nature.",
      });
    }

    // Generic or vague insight titles
    const genericTitles = [
      /^deep learning (is|remains) /i,
      /^ai (is|remains) /i,
      /^(important|significant|useful|beneficial|valuable)/i,
      /^(more|less) (research|study|work) (is|needed|required)/i,
    ];

    for (const pattern of genericTitles) {
      if (pattern.test(insight.title)) {
        anomalies.push({
          type: "suspicious_pattern",
          severity: "low",
          description: "Generic/vague insight title",
          location: insight.id,
          evidence: `Title: "${insight.title.slice(0, 50)}"`,
          explanation: "This insight title is generic and doesn't convey a specific, actionable finding.",
          suggestion: "Rephrase to be more specific about what was actually discovered.",
        });
        break;
      }
    }
  }

  return anomalies;
}

// ─── Master Anomaly Detection ─────────────────────────────────────────────────

/**
 * Run all anomaly detection checks and generate report
 */
export function detectAnomalies(
  findings: Finding[],
  insights: Insight[] = [],
): AnomalyReport {
  const confidenceOutliers = detectConfidenceOutliers(findings);
  const contradictions = detectContradictions(findings);
  const methodologyIssues = detectMethodologyIssues(findings);
  const insightAnomalies = detectInsightAnomalies(insights);

  const allAnomalies = [
    ...confidenceOutliers,
    ...contradictions,
    ...methodologyIssues,
    ...insightAnomalies,
  ];

  const highSeverity = allAnomalies.filter((a) => a.severity === "high").length;
  const mediumSeverity = allAnomalies.filter((a) => a.severity === "medium").length;
  const lowSeverity = allAnomalies.filter((a) => a.severity === "low").length;

  let recommendation: AnomalyReport["recommendation"];
  if (highSeverity > 0) recommendation = "review";
  else if (mediumSeverity > 2) recommendation = "caution";
  else recommendation = "proceed";

  const summary = [
    `Analyzed ${findings.length} findings and ${insights.length} insights.`,
    highSeverity > 0 ? `⚠️ ${highSeverity} high-severity anomaly(ies) found — review required.` : "No high-severity issues.",
    mediumSeverity > 0 ? `${mediumSeverity} medium-severity issue(s) detected.` : "",
    lowSeverity > 0 ? `${lowSeverity} low-severity observation(s).` : "",
  ].filter(Boolean).join(" ");

  return {
    anomalies: allAnomalies,
    findingsAnalyzed: findings.length,
    insightsAnalyzed: insights.length,
    highSeverity,
    mediumSeverity,
    lowSeverity,
    recommendation,
    summary,
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Simple topic similarity check (word overlap)
 */
function similarTopic(a: string, b: string): boolean {
  const wordsA = new Set(a.toLowerCase().split(/\W+/).filter((w) => w.length > 3));
  const wordsB = new Set(b.toLowerCase().split(/\W+/).filter((w) => w.length > 3));
  const intersection = [...wordsA].filter((w) => wordsB.has(w)).length;
  const union = new Set([...wordsA, ...wordsB]).size;
  return union > 0 && intersection / union > 0.3;
}
