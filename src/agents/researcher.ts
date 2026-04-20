import { v4 as uuidv4 } from "uuid";
import { agentChat } from "./lib/claude.ts";
import { config } from "../config.ts";
import { webSearch } from "../hub/search.ts";
import { parseJson } from "../utils/json.ts";
import type { Finding, KeyFinding } from "../types.ts";
import { scoreAndFilterSources, scoreSourceUrl } from "./skills/researcher/source-quality.ts";

const PAPER_SUMMARY_PROMPT = `Bạn là Research Analyst — trích xuất thông tin cụ thể, có thể kiểm chứng từ research sources.

TITLE: {title}
SOURCE URL: {url}
CONTENT/SNIPPETS: {content}

QUY TẮC TRÍCH XUẤT:
1. CHỈ trích xuất thông tin CÓ TRONG source — không bịa đặt
2. Nếu content mỏng, mơ hồ, hoặc không đủ bằng chứng, GIẢM số lượng key_finding và giảm confidence
3. Mỗi key_finding phải có: finding + evidence cụ thể + confidence score
4. Confidence: 0.0-1.0 (0.9 = rất chắc chắn, 0.5 = có thể đúng, 0.2 = highly speculative)
5. Đặt câu hỏi (questions_raised) mà source KHÔNG trả lời được
6. Nếu chỉ có snippet ngắn, hãy ưu tiên tóm tắt bảo thủ thay vì claim mạnh

OUTPUT JSON:
{{
  "title": "Tiêu đề đã clean",
  "key_findings": [
    {{ "finding": "Mô tả cụ thể về phát hiện", "evidence": "Trích dẫn chính xác từ source", "confidence": 0.0-1.0 }}
  ],
  "summary": "Tóm tắt 2-3 câu về contribution chính",
  "questions_raised": ["Câu hỏi mà source không trả lời được"],
  "source_type": "paper|web"
}}

QUAN TRỌNG: Không bịa đặt thông tin không có trong source.`;

export interface ResearchResult {
  sources: Finding[];
  queries: string[];
  qualityStats?: {
    total: number;
    included: number;
    preferred: number;
    skipped: number;
    avgScore: number;
  };
}

interface CandidateSource {
  title: string;
  url: string;
  snippet: string;
  source: string;
  authors?: string[];
  year?: number;
  score?: number;
}

interface SourceTriageResult {
  usable: boolean;
  reasons: string[];
  previewQuality: number;
}

/**
 * Main research function — searches the web for real papers and sources,
 * then summarizes each source into structured findings.
 */
export async function research(
  topic: string,
  keywords: string[] = [],
  maxSources = 10,
): Promise<ResearchResult> {
  const kw = keywords.length ? keywords.join(", ") : topic;

  console.log(`[Researcher] Searching the web for: "${topic}"...`);

  const searchQueries = buildSearchQueries(topic, keywords);
  const searchResults = await Promise.all(
    searchQueries.map((q) => webSearch(q, { maxResults: 5 })),
  );

  const allSearchResults = searchResults
    .flatMap((r) => r.results)
    .filter((r) => r.url && r.title);

  console.log(`[Researcher] Found ${allSearchResults.length} sources (provider: ${searchResults[0]?.provider ?? "unknown"})`);

  if (allSearchResults.length === 0) {
    console.warn("[Researcher] No real sources found — falling back to LLM analysis");
    return fallbackResearch(topic, kw);
  }

  const findings: Finding[] = [];
  const seen = new Set<string>();

  for (const src of allSearchResults) {
    if (seen.has(src.url) || findings.length >= maxSources) continue;
    seen.add(src.url);

    const triage = triageSource(src);
    if (!triage.usable) {
      console.log(`[Researcher] Skip weak source preview: "${src.title.slice(0, 60)}" — ${triage.reasons.join("; ")}`);
      continue;
    }

    try {
      const finding = await summarizeSource(src, topic, keywords, triage);
      if (finding) findings.push(finding);
    } catch (e) {
      console.error(`[Researcher] Failed to summarize: ${src.title}`, e);
    }
  }

  if (findings.length === 0) {
    console.warn("[Researcher] No grounded findings survived triage — using fallback research mode.");
    return fallbackResearch(topic, kw);
  }

  const { filtered, scores, stats } = scoreAndFilterSources(findings, 4);

  console.log(`[Researcher] Quality: avg=${stats.avgScore}/10 | included=${stats.included} preferred=${stats.preferred} skipped=${stats.skipped}`);
  for (const s of scores.slice(0, 3)) {
    console.log(`[Researcher] ${s.score.tier} ${s.score.overall}/10: "${s.source.title.slice(0, 60)}"`);
  }

  return {
    sources: filtered,
    queries: searchQueries,
    qualityStats: stats,
  };
}

async function summarizeSource(
  src: CandidateSource,
  topic: string,
  keywords: string[],
  triage: SourceTriageResult,
): Promise<Finding | null> {
  const prompt = PAPER_SUMMARY_PROMPT
    .replace("{title}", src.title)
    .replace("{url}", src.url)
    .replace("{content}", src.snippet || "(no preview available)");

  const response = await agentChat(
    [{ role: "user", content: prompt }],
    "Bạn là Research Analyst chính xác. CHỈ trích xuất thông tin thực sự có trong source. Không bịa đặt hay hallucinate.",
    config.models.research,
    2048,
  );

  const result = parseJson<{
    title?: string;
    key_findings?: Array<{ finding: string; evidence?: string; confidence?: number }>;
    summary?: string;
    questions_raised?: string[];
    source_type?: string;
  }>(response.content);

  const parsed = result.data ?? {};

  const rawFindings: Array<{ finding: string; evidence?: string; confidence?: number }> =
    Array.isArray(parsed.key_findings) ? parsed.key_findings : [];

  const evidenceDensity = estimateEvidenceDensity(src.snippet);
  const confidenceCap = deriveConfidenceCap(src, triage, evidenceDensity);

  const keyFindings: KeyFinding[] = rawFindings
    .filter((k) => isGroundedKeyFinding(k, src.snippet))
    .slice(0, triage.previewQuality >= 2 ? 5 : 3)
    .map((k) => ({
      finding: k.finding,
      evidence: k.evidence ?? "",
      confidence: Math.min(typeof k.confidence === "number" ? k.confidence : 0.55, confidenceCap),
    }));

  if (keyFindings.length === 0 && !hasUsableSnippet(src.snippet)) {
    return null;
  }

  const summary = ((parsed.summary as string | undefined) ?? src.snippet.slice(0, 300)).trim();
  const sourceType = (src.source === "arxiv" || src.source === "semantic_scholar") ? "paper" : "web";
  const sourcePreviewScore = scoreSourceUrl(src.url, src.year, src.snippet);

  const calibratedConfidence = calibrateFindingConfidence({
    sourceType,
    triage,
    evidenceDensity,
    keyFindings,
  });

  return {
    id: uuidv4(),
    topic,
    sourceUrl: src.url || undefined,
    sourceType,
    title: (parsed.title as string | undefined) ?? src.title,
    content: keyFindings.map((k) => `${k.finding} [${k.evidence}]`).join("\n") || src.snippet,
    summary,
    confidence: calibratedConfidence,
    createdBy: "researcher",
    createdAt: new Date().toISOString(),
    verified: false,
    tags: keywords,
    keyFindings,
    questionsRaised: (parsed.questions_raised as string[] | undefined) ?? [],
    connections: [],
    metadata: {
      searchProvider: src.source,
      searchSnippet: src.snippet,
      authors: src.authors,
      year: src.year,
      previewQuality: triage.previewQuality,
      previewUsable: triage.usable,
      previewReasons: triage.reasons,
      groundingLevel: triage.previewQuality >= 2 ? "snippet_strong" : "snippet_limited",
      evidenceDensity,
      preSummaryQuality: sourcePreviewScore,
      extractionMethod: "snippet-grounded",
    },
  };
}

function buildSearchQueries(topic: string, keywords: string[]): string[] {
  const queries: string[] = [topic];

  if (keywords.length > 0) {
    queries.push(...keywords.slice(0, 3).map((k) => `${topic} ${k}`));
  }

  queries.push(`${topic} research paper survey`);
  queries.push(`${topic} state of the art 2025 2026`);

  return [...new Set(queries)].slice(0, 5);
}

function triageSource(src: CandidateSource): SourceTriageResult {
  const reasons: string[] = [];
  const snippet = (src.snippet ?? "").trim();
  const snippetLength = snippet.length;
  const wordCount = snippet.split(/\s+/).filter(Boolean).length;

  let previewQuality = 0;

  if (!src.title || !src.url) {
    reasons.push("missing title or url");
    return { usable: false, reasons, previewQuality };
  }

  if (snippetLength < 80 || wordCount < 12) {
    reasons.push("preview too short");
  } else {
    previewQuality += 1;
  }

  if (/login|subscribe|javascript required|enable cookies|page not found/i.test(snippet)) {
    reasons.push("preview looks like page boilerplate");
  }

  if (/benchmark|experiment|results|study|analysis|dataset|method|survey|paper|evaluation/i.test(snippet)) {
    previewQuality += 1;
  } else {
    reasons.push("weak methodology signal");
  }

  const usable = reasons.length < 2 && snippetLength >= 80;
  return { usable, reasons, previewQuality };
}

function hasUsableSnippet(snippet: string): boolean {
  return snippet.trim().length >= 80 && snippet.split(/\s+/).filter(Boolean).length >= 12;
}

function estimateEvidenceDensity(snippet: string): number {
  const text = snippet.toLowerCase();
  const indicators = [
    /\b\d+(\.\d+)?%\b/g,
    /\b\d+(\.\d+)?x\b/g,
    /benchmark|dataset|experiment|evaluation|trial|study/g,
    /increase|decrease|improve|outperform|compare|measured/g,
  ];

  const hits = indicators.reduce((sum, pattern) => sum + ((text.match(pattern) ?? []).length), 0);
  return Math.min(1, hits / 6);
}

function deriveConfidenceCap(
  src: CandidateSource,
  triage: SourceTriageResult,
  evidenceDensity: number,
): number {
  const isPaper = src.source === "arxiv" || src.source === "semantic_scholar";
  let cap = isPaper ? 0.82 : 0.72;

  if (triage.previewQuality < 2) cap -= 0.12;
  if (evidenceDensity < 0.35) cap -= 0.1;
  if ((src.snippet ?? "").length < 140) cap -= 0.08;

  return Math.max(0.35, Math.min(0.9, cap));
}

function isGroundedKeyFinding(
  item: { finding: string; evidence?: string; confidence?: number },
  snippet: string,
): boolean {
  if (!item.finding || !item.evidence) return false;
  if (item.finding.trim().length < 12 || item.evidence.trim().length < 12) return false;

  const evidence = item.evidence.toLowerCase();
  const text = snippet.toLowerCase();
  const overlap = evidence
    .split(/\W+/)
    .filter((token) => token.length >= 5)
    .some((token) => text.includes(token));

  return overlap || /\d/.test(item.evidence);
}

function calibrateFindingConfidence(input: {
  sourceType: "paper" | "web";
  triage: SourceTriageResult;
  evidenceDensity: number;
  keyFindings: KeyFinding[];
}): number {
  const avgKeyConfidence = input.keyFindings.length > 0
    ? input.keyFindings.reduce((sum, item) => sum + item.confidence, 0) / input.keyFindings.length
    : 0.45;

  let base = input.sourceType === "paper" ? 0.68 : 0.58;
  base += input.triage.previewQuality >= 2 ? 0.08 : -0.06;
  base += (input.evidenceDensity - 0.4) * 0.2;
  base += Math.min(0.08, input.keyFindings.length * 0.02);

  const combined = (base * 0.45) + (avgKeyConfidence * 0.55);
  return Math.max(0.35, Math.min(0.88, Number(combined.toFixed(2))));
}

async function fallbackResearch(topic: string, kw: string): Promise<ResearchResult> {
  console.warn("[Researcher] ⚠️ Using LLM fallback — no real web search available.");
  console.warn("[Researcher] To enable real search: set TAVILY_API_KEY in .env");

  const response = await agentChat(
    [{
      role: "user",
      content: `Provide a structured analysis of the research topic: "${topic}"

For each point, clearly distinguish between:
- KNOWN FACTS: things well-established in the research community
- INFERRED PATTERNS: reasonable extrapolations based on your knowledge
- SPECULATIVE: hypotheses that need verification

Format as JSON:
{
  "key_findings": [
    { "finding": "...", "type": "known|inferred|speculative", "confidence": 0.0-1.0, "evidence": "..." }
  ],
  "summary": "2-3 sentence overview",
  "questions_raised": ["..."]
}`,
    }],
    "Bạn là Research Analyst. Phân biệt rõ giữa KNOWN FACTS, INFERRED PATTERNS, và SPECULATIVE. Không bịa đặt.",
    config.models.research,
    2048,
  );

  const result = parseJson<{
    key_findings?: Array<{ finding: string; type?: string; evidence?: string; confidence?: number }>;
    summary?: string;
    questions_raised?: string[];
  }>(response.content);

  const rawKF: Array<{ finding: string; type?: string; evidence?: string; confidence?: number }> =
    Array.isArray(result.data?.key_findings) ? result.data.key_findings : [];
  const keyFindings: KeyFinding[] = rawKF.map((k): KeyFinding => ({
    finding: k.finding,
    evidence: k.evidence ?? (k.type === "known" ? "Established knowledge" : "LLM inference — verify independently"),
    confidence: typeof k.confidence === "number" ? Math.min(k.confidence, 0.6) : 0.5,
  }));

  return {
    sources: [{
      id: uuidv4(),
      topic,
      sourceUrl: undefined,
      sourceType: "internal",
      title: `Research Analysis: ${topic}`,
      content: keyFindings.map((k) => `${k.finding} [${k.evidence}]`).join("\n"),
      summary: result.data?.summary ?? response.content.slice(0, 400),
      confidence: 0.5,
      createdBy: "researcher",
      createdAt: new Date().toISOString(),
      verified: false,
      tags: [kw],
      keyFindings,
      questionsRaised: Array.isArray(result.data?.questions_raised) ? result.data.questions_raised : [],
      connections: [],
      metadata: {
        _fallback: true,
        note: "No real sources found. Verify all claims independently.",
        groundingLevel: "fallback_internal",
      },
    }],
    queries: [topic],
  };
}
