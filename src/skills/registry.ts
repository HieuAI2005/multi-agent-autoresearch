import type { AgentName } from "../types.ts";
import type { AgentSkillSpec, SkillId, SkillRegistry, SkillTrigger } from "./types.ts";

const SKILLS: AgentSkillSpec[] = [
  {
    id: "task-decomposition",
    agent: "orchestrator",
    phase: "planning",
    status: "active",
    version: "1.0.0",
    title: "Task Decomposition",
    summary: "Breaks a large research goal into focused subtasks with clear ownership and dependencies.",
    docPath: "docs/skills/orchestrator/task-decomposition.md",
    triggers: ["topic_is_broad", "needs_decomposition"],
    inputFields: [
      { name: "topic", required: true, description: "Primary research topic or objective." },
      { name: "keywords", required: false, description: "Optional keywords to narrow decomposition." },
      { name: "availableAgents", required: true, description: "Agents available for routing." },
    ],
    outputFields: [
      { name: "subtasks", description: "Structured list of subtasks with type, priority, and assigned agent." },
    ],
    qualityGates: [
      { id: "no-generic-subtasks", description: "Subtasks must be specific and non-generic.", severity: "major" },
      { id: "clear-owner", description: "Each subtask must have an appropriate owner agent.", severity: "critical" },
    ],
    fallbackSkillIds: ["agent-routing"],
    tags: ["planning", "decomposition", "orchestration"],
  },
  {
    id: "agent-routing",
    agent: "orchestrator",
    phase: "planning",
    status: "active",
    version: "1.0.0",
    title: "Agent Routing",
    summary: "Assigns subtasks to the most appropriate specialized agent.",
    docPath: "docs/skills/orchestrator/agent-routing.md",
    triggers: ["needs_routing"],
    inputFields: [
      { name: "subtask", required: true, description: "Subtask to route." },
      { name: "sessionContext", required: false, description: "Current session context and partial outputs." },
    ],
    outputFields: [
      { name: "assignedAgent", description: "Selected agent for the subtask." },
      { name: "dependencies", description: "Any upstream agent outputs required first." },
    ],
    qualityGates: [
      { id: "correct-specialization", description: "Selected agent must match the task class.", severity: "critical" },
    ],
    fallbackSkillIds: ["task-decomposition"],
    tags: ["planning", "routing", "assignment"],
  },
  {
    id: "parallelization-planning",
    agent: "orchestrator",
    phase: "planning",
    status: "active",
    version: "1.0.0",
    title: "Parallelization Planning",
    summary: "Groups independent subtasks into safe execution waves.",
    docPath: "docs/skills/orchestrator/parallelization-planning.md",
    triggers: ["needs_parallel_plan"],
    inputFields: [
      { name: "subtasks", required: true, description: "Structured subtasks to schedule." },
      { name: "dependencyGraph", required: false, description: "Optional dependency graph." },
    ],
    outputFields: [
      { name: "waves", description: "Execution waves for parallel processing." },
      { name: "criticalPath", description: "Minimal dependency path to completion." },
    ],
    qualityGates: [
      { id: "no-hidden-dependency", description: "Tasks in the same wave must be input-independent.", severity: "critical" },
    ],
    fallbackSkillIds: ["task-decomposition"],
    tags: ["planning", "parallelism", "latency"],
  },
  {
    id: "source-discovery",
    agent: "researcher",
    phase: "research",
    status: "active",
    version: "1.0.0",
    title: "Source Discovery",
    summary: "Finds relevant candidate sources across supported search providers.",
    docPath: "docs/skills/researcher/source-discovery.md",
    triggers: ["source_search_required"],
    inputFields: [
      { name: "topic", required: true, description: "Research topic." },
      { name: "keywords", required: false, description: "Optional query expansion hints." },
      { name: "maxSources", required: false, description: "Desired maximum number of sources." },
    ],
    outputFields: [
      { name: "queries", description: "Executed search queries." },
      { name: "sources", description: "Candidate source list with provider metadata." },
    ],
    qualityGates: [
      { id: "non-empty-source-set", description: "Should return at least one candidate source or explicit fallback condition.", severity: "critical" },
    ],
    fallbackSkillIds: ["fallback-research-mode"],
    tags: ["search", "sources", "retrieval"],
  },
  {
    id: "source-quality-scoring",
    agent: "researcher",
    phase: "research",
    status: "active",
    version: "1.0.0",
    title: "Source Quality Scoring",
    summary: "Scores and ranks sources based on credibility, recency, methodology, and citation signals.",
    docPath: "docs/skills/researcher/source-quality-scoring.md",
    triggers: ["source_quality_unknown"],
    inputFields: [
      { name: "sources", required: true, description: "Candidate sources or summarized findings." },
    ],
    outputFields: [
      { name: "score", description: "Structured quality score with recommendation and breakdown." },
    ],
    qualityGates: [
      { id: "explainable-score", description: "Each score must include an interpretable breakdown.", severity: "major" },
      { id: "conservative-web-scoring", description: "General web sources must not be over-scored.", severity: "critical" },
    ],
    fallbackSkillIds: ["source-discovery"],
    tags: ["ranking", "credibility", "triage"],
  },
  {
    id: "evidence-extraction",
    agent: "researcher",
    phase: "research",
    status: "active",
    version: "1.0.0",
    title: "Evidence Extraction",
    summary: "Transforms source content into grounded findings with evidence-backed claims.",
    docPath: "docs/skills/researcher/evidence-extraction.md",
    triggers: ["needs_grounded_findings"],
    inputFields: [
      { name: "source", required: true, description: "Source content and metadata to summarize." },
      { name: "topic", required: true, description: "Parent research topic." },
    ],
    outputFields: [
      { name: "finding", description: "Structured finding with title, summary, key findings, and confidence." },
    ],
    qualityGates: [
      { id: "claim-has-evidence", description: "Each key finding must include evidence text.", severity: "critical" },
      { id: "confidence-calibrated", description: "Confidence must reflect evidence strength.", severity: "major" },
    ],
    fallbackSkillIds: ["fallback-research-mode"],
    tags: ["extraction", "grounding", "findings"],
  },
  {
    id: "fallback-research-mode",
    agent: "researcher",
    phase: "research",
    status: "active",
    version: "1.0.0",
    title: "Fallback Research Mode",
    summary: "Produces clearly labeled internal analysis when real sources are unavailable.",
    docPath: "docs/skills/researcher/SKILL.md",
    triggers: ["no_real_sources_available"],
    inputFields: [
      { name: "topic", required: true, description: "Research topic requiring fallback analysis." },
    ],
    outputFields: [
      { name: "finding", description: "Single internal finding flagged as fallback output." },
    ],
    qualityGates: [
      { id: "fallback-labeled", description: "Fallback outputs must be clearly marked as non-grounded and requiring verification.", severity: "critical" },
    ],
    tags: ["fallback", "degraded-mode"],
  },
  {
    id: "cross-paper-synthesis",
    agent: "reasoner",
    phase: "reasoning",
    status: "active",
    version: "1.0.0",
    title: "Cross-Paper Synthesis",
    summary: "Combines multiple findings into higher-order patterns and mechanisms.",
    docPath: "docs/skills/reasoner/cross-paper-synthesis.md",
    triggers: ["multiple_findings_available"],
    inputFields: [
      { name: "findings", required: true, description: "Grounded findings available for synthesis." },
      { name: "graphContext", required: false, description: "Knowledge graph context to avoid rediscovery." },
    ],
    outputFields: [
      { name: "insight", description: "Synthesis insight supported by multiple evidence refs." },
    ],
    qualityGates: [
      { id: "multi-source-support", description: "Insight must cite at least two findings.", severity: "critical" },
      { id: "non-paraphrase", description: "Insight must add pattern-level value beyond restating findings.", severity: "major" },
    ],
    fallbackSkillIds: ["gap-discovery"],
    tags: ["reasoning", "synthesis", "insight"],
  },
  {
    id: "contradiction-hunting",
    agent: "reasoner",
    phase: "reasoning",
    status: "active",
    version: "1.0.0",
    title: "Contradiction Hunting",
    summary: "Explains conflicting findings through context, methods, and boundary conditions.",
    docPath: "docs/skills/reasoner/contradiction-hunting.md",
    triggers: ["conflicting_findings_detected", "failure_signal_detected"],
    inputFields: [
      { name: "findings", required: true, description: "Findings that may contain conflicting claims." },
      { name: "anomalySignals", required: false, description: "Optional analyst/reviewer anomaly signals." },
    ],
    outputFields: [
      { name: "insight", description: "Contradiction insight with both sides cited and explained." },
    ],
    qualityGates: [
      { id: "both-sides-cited", description: "Contradiction output must cite both sides of the conflict.", severity: "critical" },
      { id: "false-conflict-avoidance", description: "Do not mark different settings as contradictions without justification.", severity: "critical" },
    ],
    fallbackSkillIds: ["cross-paper-synthesis"],
    tags: ["reasoning", "conflict", "analysis"],
  },
  {
    id: "gap-discovery",
    agent: "reasoner",
    phase: "reasoning",
    status: "active",
    version: "1.0.0",
    title: "Gap Discovery",
    summary: "Identifies underexplored questions, missing evaluations, and research opportunities.",
    docPath: "docs/skills/reasoner/gap-discovery.md",
    triggers: ["open_questions_detected", "multiple_findings_available"],
    inputFields: [
      { name: "findings", required: true, description: "Findings and open questions from the session." },
      { name: "graphContext", required: false, description: "Knowledge graph context for missing-node reasoning." },
    ],
    outputFields: [
      { name: "insight", description: "Gap insight describing what is missing and why it matters." },
    ],
    qualityGates: [
      { id: "specific-gap", description: "Gap must be concrete and not a generic call for more research.", severity: "critical" },
    ],
    fallbackSkillIds: ["cross-paper-synthesis"],
    tags: ["reasoning", "gaps", "future-work"],
  },
];

export const skillRegistry: SkillRegistry = {
  version: "1.0.0",
  generatedAt: new Date().toISOString(),
  skills: SKILLS,
};

export function getSkillsForAgent(agent: AgentName): AgentSkillSpec[] {
  return SKILLS.filter((skill) => skill.agent === agent);
}

export function getSkillById(id: SkillId): AgentSkillSpec | undefined {
  return SKILLS.find((skill) => skill.id === id);
}

export function findSkillsByTrigger(trigger: SkillTrigger): AgentSkillSpec[] {
  return SKILLS.filter((skill) => skill.triggers.includes(trigger));
}

export function getActiveSkills(): AgentSkillSpec[] {
  return SKILLS.filter((skill) => skill.status === "active");
}
