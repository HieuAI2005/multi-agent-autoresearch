import type { AgentName } from "../types.ts";

export type SkillId =
  | "task-decomposition"
  | "agent-routing"
  | "parallelization-planning"
  | "knowledge-reuse-decision"
  | "retry-and-recovery"
  | "confidence-based-escalation"
  | "query-expansion"
  | "source-discovery"
  | "source-quality-scoring"
  | "duplicate-collapse"
  | "evidence-extraction"
  | "citation-grounding"
  | "fallback-research-mode"
  | "cross-paper-synthesis"
  | "contradiction-hunting"
  | "gap-discovery"
  | "cross-domain-transfer"
  | "temporal-analysis"
  | "failure-analysis"
  | "evidence-strength-estimation"
  | "novelty-ranking";

export type SkillPhase =
  | "planning"
  | "research"
  | "analysis"
  | "reasoning"
  | "writing"
  | "review"
  | "recovery";

export type SkillStatus = "draft" | "active" | "experimental" | "deprecated";

export type SkillTrigger =
  | "topic_is_broad"
  | "needs_decomposition"
  | "needs_routing"
  | "needs_parallel_plan"
  | "has_prior_knowledge"
  | "source_search_required"
  | "source_quality_unknown"
  | "duplicate_sources_detected"
  | "needs_grounded_findings"
  | "no_real_sources_available"
  | "multiple_findings_available"
  | "conflicting_findings_detected"
  | "open_questions_detected"
  | "time_signal_available"
  | "failure_signal_detected";

export interface SkillInputField {
  name: string;
  required: boolean;
  description: string;
}

export interface SkillOutputField {
  name: string;
  description: string;
}

export interface SkillQualityGate {
  id: string;
  description: string;
  severity: "critical" | "major" | "minor";
}

export interface AgentSkillSpec {
  id: SkillId;
  agent: AgentName;
  phase: SkillPhase;
  status: SkillStatus;
  version: string;
  title: string;
  summary: string;
  docPath: string;
  triggers: SkillTrigger[];
  inputFields: SkillInputField[];
  outputFields: SkillOutputField[];
  qualityGates: SkillQualityGate[];
  fallbackSkillIds?: SkillId[];
  tags: string[];
}

export interface SkillRegistry {
  version: string;
  generatedAt: string;
  skills: AgentSkillSpec[];
}
