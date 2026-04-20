/**
 * Logical Fallacies Taxonomy — Reviewer Knowledge Base
 *
 * Detects common logical fallacies in research claims.
 */

export interface Fallacy {
  id: string;
  name: string;
  description: string;
  detectionPatterns: RegExp[];
  severity: "critical" | "major" | "minor";
  example: string;
  mitigation: string;
}

export const LOGICAL_FALLACIES: Fallacy[] = [
  {
    id: "confirmation_bias",
    name: "Confirmation Bias",
    description: "Favoring information that confirms prior beliefs while ignoring contradictory evidence.",
    detectionPatterns: [
      /only evidence (supporting|favoring)/i,
      /ignore[s]? (contrary|opposing|disconfirming)/i,
      /selectively? (cite|pick|choose)/i,
      /cherry[- ]?picked?/i,
    ],
    severity: "major",
    example: "Citing only studies that support the hypothesis while ignoring contradictory evidence",
    mitigation: "Require citation of both supporting and opposing studies",
  },
  {
    id: "survivorship_bias",
    name: "Survivorship Bias",
    description: "Focusing on successful cases while overlooking failures that produce the same selection bias.",
    detectionPatterns: [
      /only (successful|winners|survivors?)/i,
      /failed (companies?|startups?|attempts?)/i,
      /success stories?/i,
      /look(s|ing)? at (companies?|products?|approaches?) that (succeeded|worked)/i,
    ],
    severity: "major",
    example: "Studying only companies that succeeded without examining failures",
    mitigation: "Always include analysis of failures and dropouts",
  },
  {
    id: "p_hacking",
    name: "P-Hacking / Data Dredging",
    description: "Manipulating data analysis to find statistically significant results.",
    detectionPatterns: [
      /p[.\-]?hacking/i,
      /data dredg/i,
      /post[.\-]?hoc (analysis|test|selection)/i,
      /multiple (comparisons?|tests?) without (correction|adjustment)/i,
      /significant (result|findings?|differences?)/i,
      /peeking at data/i,
    ],
    severity: "critical",
    example: "Running 20 statistical tests and only reporting the 2 with p < 0.05",
    mitigation: "Require pre-registration and correction for multiple comparisons",
  },
  {
    id: "harking",
    name: "HARKing (Hypothesizing After Results are Known)",
    description: "Presenting post-hoc explanations as if they were pre-planned hypotheses.",
    detectionPatterns: [
      /as (we|this study|i) predicted/i,
      /we (hypothesized|speculated)/i,
      /retrospectively (interpret|finding|examine)/i,
      /consistent with (our|the) (hypothesis|expectation)/i,
      /this (suggests|implies|confirms) that/i,
    ],
    severity: "major",
    example: "Running an analysis, finding a result, then claiming you hypothesized it beforehand",
    mitigation: "Distinguish between confirmatory and exploratory analyses",
  },
  {
    id: "correlation_causation",
    name: "Correlation ≠ Causation",
    description: "Assuming causation from correlation without sufficient evidence.",
    detectionPatterns: [
      /therefore (causes?|leads?|results? in)/i,
      /as a result of/i,
      /because of (this|the).*(increases?|decreases?|improves?)/i,
      /leads to (significant | )?(improvement|decline|increase|decrease)/i,
      /causes? (an | )?(increase|decrease|improvement|decline)/i,
      /associated with/i,
    ],
    severity: "major",
    example: "Claiming X causes Y based solely on correlation",
    mitigation: "Require evidence of temporality, dose-response, and plausibility",
  },
  {
    id: "base_rate_fallacy",
    name: "Base Rate Fallacy",
    description: "Ignoring base rates when estimating probabilities.",
    detectionPatterns: [
      /likely (to|that).*(but|however)/i,
      /unlikely (to|that)/i,
      /high (probability|likelihood)/i,
      /common (among|amongst)/i,
      /rare (event|cases?|occurrences?)/i,
      /despite (being|having) (low|rare)/i,
    ],
    severity: "minor",
    example: "Claiming an event is likely without considering its base rate",
    mitigation: "Report base rates and use Bayesian reasoning",
  },
  {
    id: "anecdotal_evidence",
    name: "Anecdotal Evidence",
    description: "Using isolated examples instead of statistical evidence.",
    detectionPatterns: [
      /for example.*(company|person|case)/i,
      /take.*(company|case|example|instance)/i,
      /case study.*(shows?|demonstrates?|reveals?)/i,
      /individual (case|example|success)/i,
      /anecdotal (evidence|example|reports?)/i,
    ],
    severity: "minor",
    example: "Using a single success story to claim a general approach works",
    mitigation: "Require statistical evidence across a representative sample",
  },
  {
    id: "appeal_to_authority",
    name: "Appeal to Authority",
    description: "Using authority figures' opinions as evidence.",
    detectionPatterns: [
      /according to (experts?|researchers?|studies?)/i,
      /expert(s)? (say|believe|claim|recommend)/i,
      /widely (accepted|believed|adopted)/i,
      /(well[.\- ])?known (fact|truth|principle)/i,
    ],
    severity: "minor",
    example: "Citing an expert's opinion as proof rather than evidence",
    mitigation: "Distinguish expert opinion from empirical evidence",
  },
];

/**
 * Detect fallacies in text
 */
export function detectFallacies(
  text: string,
): Array<{ fallacy: Fallacy; match: string; position: number }> {
  const results: Array<{ fallacy: Fallacy; match: string; position: number }> = [];

  for (const fallacy of LOGICAL_FALLACIES) {
    for (const pattern of fallacy.detectionPatterns) {
      const match = text.match(pattern);
      if (match) {
        results.push({
          fallacy,
          match: match[0]!,
          position: match.index ?? 0,
        });
        break; // one match per fallacy
      }
    }
  }

  return results;
}

/**
 * Get severity summary
 */
export function getFallacySummary(
  text: string,
): { critical: number; major: number; minor: number; issues: string[] } {
  const detected = detectFallacies(text);
  const critical = detected.filter((d) => d.fallacy.severity === "critical").length;
  const major = detected.filter((d) => d.fallacy.severity === "major").length;
  const minor = detected.filter((d) => d.fallacy.severity === "minor").length;
  const issues = detected.map((d) => `[${d.fallacy.severity.toUpperCase()}] ${d.fallacy.name}: "${d.match}"`);
  return { critical, major, minor, issues };
}
