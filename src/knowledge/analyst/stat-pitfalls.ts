/**
 * Statistical Pitfalls — Analyst Knowledge Base
 *
 * Common statistical mistakes in research analysis.
 */

export interface StatPitfall {
  id: string;
  name: string;
  description: string;
  detectionPatterns: string[];
  severity: "critical" | "major" | "minor";
  suggestion: string;
  example: string;
}

export const STAT_PITFALLS: StatPitfall[] = [
  {
    id: "small_sample",
    name: "Small Sample Size",
    description: "Drawing conclusions from too few data points — results are unreliable.",
    detectionPatterns: ["n=1", "n=2", "n=3", "few subjects", "small sample", "pilot study", "preliminary results", "limited sample"],
    severity: "major",
    suggestion: "Increase sample size, or add confidence intervals and acknowledge as preliminary.",
    example: "Claiming a drug works based on n=5 patients",
  },
  {
    id: "missing_pvalue",
    name: "Missing p-value / Statistical Significance",
    description: "Claiming significance without reporting the p-value or confidence interval.",
    detectionPatterns: ["significant improvement", "significantly better", "improved but", "statistically meaningful", "no p-value reported"],
    severity: "critical",
    suggestion: "Always report p-values, confidence intervals, and effect sizes.",
    example: "Claiming 'X is significantly better' without reporting p=0.04",
  },
  {
    id: "multiple_comparisons",
    name: "Multiple Comparisons Problem",
    description: "Running many tests without correction increases false positive rate.",
    detectionPatterns: ["multiple comparisons", "bonferroni", "fishers lsd", "tukey hsd", "fdr correction", "tested 50+ hypotheses"],
    severity: "major",
    suggestion: "Apply Bonferroni, FDR, or Tukey correction when doing multiple comparisons.",
    example: "Testing 20 different metrics and reporting the best one as significant",
  },
  {
    id: "selection_bias",
    name: "Selection Bias",
    description: "Non-random sample selection leads to biased results.",
    detectionPatterns: ["convenience sample", "self-selected", "volunteer", "selected sample", "non-random", "biased sample"],
    severity: "major",
    suggestion: "Use random sampling or acknowledge as a limitation.",
    example: "Surveying only people who visited your website",
  },
  {
    id: "effect_size_missing",
    name: "Effect Size Not Reported",
    description: "Statistical significance without practical significance.",
    detectionPatterns: ["statistically significant but", "significant improvement", "p<0.05", "highly significant"],
    severity: "minor",
    suggestion: "Report effect size (Cohen's d, odds ratio, R²) alongside p-values.",
    example: "p < 0.001 but effect size is only 0.01",
  },
  {
    id: "correlation_confusion",
    name: "Correlation ≠ Causation",
    description: "Assuming causation from correlation without evidence.",
    detectionPatterns: ["therefore", "causes", "leads to", "results in", "because of", "drives", "determines"],
    severity: "major",
    suggestion: "Require evidence of temporality, dose-response, and plausibility before claiming causation.",
    example: "Ice cream sales correlate with drowning deaths → ice cream doesn't cause drowning",
  },
  {
    id: "survivorship_graph",
    name: "Survivorship Bias in Graphs",
    description: "Only showing surviving/selected cases distorts the picture.",
    detectionPatterns: ["selected companies", "top performers", "successful startups", "best examples"],
    severity: "major",
    suggestion: "Always show the full distribution including failures.",
    example: "Showing only companies that survived to claim success strategies work",
  },
  {
    id: "regression_omitted_vars",
    name: "Omitted Variable Bias",
    description: "Leaving out important variables from regression models.",
    detectionPatterns: ["controlling for", "adjusted for", "multivariate", "regression analysis"],
    severity: "major",
    suggestion: "Include all relevant confounders and discuss omitted variable risk.",
    example: "Claiming education causes higher income without controlling for family wealth",
  },
  {
    id: "overfitting",
    name: "Overfitting / Hyperparameter Tuning",
    description: "Model tuned too tightly to training data — won't generalize.",
    detectionPatterns: ["train accuracy", "test accuracy", "cross-validation", "validation set", "hyperparameter tuning"],
    severity: "critical",
    suggestion: "Use held-out test set and report generalization gap between train and test performance.",
    example: "99% train accuracy, 60% test accuracy",
  },
  {
    id: "cherry_picking",
    name: "Cherry-Picking Results",
    description: "Selectively reporting favorable results while hiding unfavorable ones.",
    detectionPatterns: ["selected results", "best result", "top performing", "selected metrics", "only show"],
    severity: "major",
    suggestion: "Pre-register analysis plan and report all metrics collected.",
    example: "Showing accuracy on 3 datasets when method failed on 7 others",
  },
  {
    id: "reproducibility_missing",
    name: "Reproducibility Issues",
    description: "Method not described in enough detail to reproduce.",
    detectionPatterns: ["see paper", "as in", "following", "same as", "standard protocol", "reproduce"],
    severity: "major",
    suggestion: "Provide full method details: hyperparameters, preprocessing, random seeds, compute.",
    example: "Reporting results without specifying random seed or preprocessing steps",
  },
  {
    id: "base_rate_neglect",
    name: "Base Rate Neglect",
    description: "Ignoring the prior probability when interpreting results.",
    detectionPatterns: ["rare disease", "high accuracy", "false positive", "positive test"],
    severity: "minor",
    suggestion: "Report positive predictive value and discuss base rates.",
    example: "99% accurate test but disease prevalence is 0.1% → most positives are false",
  },
];

/**
 * Detect statistical pitfalls in text
 */
export function detectStatPitfalls(
  text: string,
): Array<{ pitfall: StatPitfall; matched: string }> {
  const results: Array<{ pitfall: StatPitfall; matched: string }> = [];

  for (const pitfall of STAT_PITFALLS) {
    for (const pattern of pitfall.detectionPatterns) {
      if (text.toLowerCase().includes(pattern.toLowerCase())) {
        results.push({ pitfall, matched: pattern });
        break; // one match per pitfall
      }
    }
  }

  return results;
}

/**
 * Check findings for statistical quality
 */
export function checkStatisticalQuality(findings: Array<{
  content: string;
  title?: string;
}>): {
  score: number;       // 0-10
  issues: string[];
  recommendations: string[];
} {
  const allText = findings.map((f) => `${f.title ?? ""} ${f.content}`).join(" ");
  const detected = detectStatPitfalls(allText);

  const critical = detected.filter((d) => d.pitfall.severity === "critical").length;
  const major = detected.filter((d) => d.pitfall.severity === "major").length;
  const minor = detected.filter((d) => d.pitfall.severity === "minor").length;

  const score = Math.max(0, 10 - critical * 3 - major * 1.5 - minor * 0.5);
  const issues = detected.map((d) => `[${d.pitfall.severity.toUpperCase()}] ${d.pitfall.name}: "${d.matched}"`);
  const recommendations = [...new Set(detected.map((d) => d.pitfall.suggestion))];

  return { score, issues, recommendations };
}
