import { performance } from "node:perf_hooks";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runResearchPipeline } from "../src/agents/orchestrator.ts";
import type { Finding, Insight } from "../src/types.ts";

interface BenchmarkCase {
  id: string;
  topic: string;
  keywords?: string[];
  expectedSignals?: string[];
  forbiddenPatterns?: string[];
  difficulty?: string;
  notes?: string;
}

interface BenchmarkResult {
  id: string;
  topic: string;
  durationMs: number;
  findingsCount: number;
  insightsCount: number;
  reusedCount: number;
  graphNodes: number;
  graphEdges: number;
  metrics: {
    evidenceRefCoverage: number;
    multiSourceInsightRate: number;
    genericInsightRate: number;
    citationMismatchRate: number;
    expectedSignalCoverage: number;
    forbiddenPatternRate: number;
  };
  telemetry?: {
    totalDurationMs?: number;
    phases: Array<{ phase: string; durationMs?: number; status: string }>;
  };
}

function loadCases(): BenchmarkCase[] {
  const path = resolve(process.cwd(), "benchmarks/core-cases.json");
  return JSON.parse(readFileSync(path, "utf-8")) as BenchmarkCase[];
}

function computeMetrics(
  findings: Finding[],
  insights: Insight[],
  expectedSignals: string[] = [],
  forbiddenPatterns: string[] = [],
) {
  const findingIds = new Set(findings.map((f) => f.id));
  const insightTexts = insights.map((i) => `${i.title} ${i.summary}`.toLowerCase());

  const evidenceRefCoverage = insights.length === 0
    ? 0
    : insights.filter((i) => i.evidenceRefs.length > 0).length / insights.length;

  const multiSourceInsightRate = insights.length === 0
    ? 0
    : insights.filter((i) => i.evidenceRefs.length >= 2).length / insights.length;

  const genericTerms = ["important", "useful", "significant", "beneficial"];
  const genericInsightRate = insights.length === 0
    ? 0
    : insights.filter((i) => genericTerms.some((t) => i.title.toLowerCase().includes(t))).length / insights.length;

  const citationMismatchRate = insights.length === 0
    ? 0
    : insights.filter((i) => i.evidenceRefs.some((ref) => !findingIds.has(ref))).length / insights.length;

  const expectedSignalCoverage = expectedSignals.length === 0
    ? 1
    : expectedSignals.filter((signal) => insightTexts.some((text) => text.includes(signal.toLowerCase()))).length / expectedSignals.length;

  const forbiddenPatternRate = forbiddenPatterns.length === 0
    ? 0
    : forbiddenPatterns.filter((pattern) => insightTexts.some((text) => text.includes(pattern.toLowerCase()))).length / forbiddenPatterns.length;

  return {
    evidenceRefCoverage,
    multiSourceInsightRate,
    genericInsightRate,
    citationMismatchRate,
    expectedSignalCoverage,
    forbiddenPatternRate,
  };
}

async function runCase(testCase: BenchmarkCase): Promise<BenchmarkResult> {
  const start = performance.now();
  const result = await runResearchPipeline(testCase.topic, testCase.keywords ?? []);
  const durationMs = performance.now() - start;

  return {
    id: testCase.id,
    topic: testCase.topic,
    durationMs,
    findingsCount: result.findings.length,
    insightsCount: result.insights.insights.length,
    reusedCount: result.reusedFromKnowledgeHub.length,
    graphNodes: result.graphStats.nodes,
    graphEdges: result.graphStats.edges,
    metrics: computeMetrics(
      result.findings,
      result.insights.insights,
      testCase.expectedSignals,
      testCase.forbiddenPatterns,
    ),
    telemetry: {
      totalDurationMs: result.telemetry?.totalDurationMs,
      phases: (result.telemetry?.phases ?? []).map((phase) => ({
        phase: phase.phase,
        durationMs: phase.durationMs,
        status: phase.status,
      })),
    },
  };
}

async function main() {
  const cases = loadCases();
  const results: BenchmarkResult[] = [];

  for (const testCase of cases) {
    console.log(`\n[Benchmark] Running ${testCase.id}: ${testCase.topic}`);
    try {
      const result = await runCase(testCase);
      results.push(result);
      console.log(JSON.stringify(result, null, 2));
    } catch (error) {
      console.error(`[Benchmark] Failed ${testCase.id}:`, error);
    }
  }

  console.log("\n[Benchmark] Summary");
  console.log(JSON.stringify(results, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
