/**
 * Knowledge Base Index — Central export for all knowledge bases
 */

// Reasoner
export { EVIDENCE_HIERARCHY, getEvidenceWeight, adjustConfidenceForEvidence } from "./reasoner/evidence-hierarchy.ts";
export type { EvidenceLevel } from "./reasoner/evidence-hierarchy.ts";

// Reviewer
export { LOGICAL_FALLACIES, detectFallacies, getFallacySummary } from "./reviewer/logical-fallacies.ts";
export type { Fallacy } from "./reviewer/logical-fallacies.ts";

// Coder
export { BUG_PATTERNS, scanForBugPatterns, getPatternsByCategory, getPatternsBySeverity } from "./coder/bug-patterns.ts";
export type { BugPattern } from "./coder/bug-patterns.ts";

// Analyst
export { STAT_PITFALLS, detectStatPitfalls, checkStatisticalQuality } from "./analyst/stat-pitfalls.ts";
export type { StatPitfall } from "./analyst/stat-pitfalls.ts";

// Writer
export { CITATION_STYLES, formatCitation, detectStyleFromField } from "./writer/citation-styles.ts";
export type { CitationStyle } from "./writer/citation-styles.ts";
