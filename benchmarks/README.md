# ORIN Backend Benchmark Plan

## Mục tiêu
Đo chất lượng core backend trước khi tối ưu frontend/CLI.

## Benchmark dimensions
- Accuracy
- Hallucination risk
- Latency
- Reliability
- Grounding coverage

## Core metrics

### Accuracy
- `finding_precision`
- `insight_support_rate`
- `session_usefulness_score`

### Hallucination
- `unsupported_claim_rate`
- `citation_mismatch_rate`
- `fabricated_reference_rate`
- `generic_insight_rate`

### Latency
- `research_ms`
- `reasoning_ms`
- `review_ms`
- `end_to_end_ms`
- `time_to_first_finding_ms`

### Reliability
- `parse_failure_rate`
- `provider_failure_rate`
- `fallback_rate`

## Benchmark task categories
- RAG / LLM systems
- General ML
- Scientific literature synthesis
- Contradiction-heavy topics
- Sparse-source topics

## Initial benchmark design

Mỗi benchmark case nên có:
- `id`
- `topic`
- `keywords`
- `expectedSignals`
- `forbiddenPatterns`
- `difficulty`
- `notes`

## Evaluation approach v1

V1 dùng heuristic + structural checks:
- có findings không
- insight có cite refs hợp lệ không
- insight có đủ số refs tối thiểu không
- confidence có vượt ngưỡng vô lý không
- output có generic patterns không
- deterministic reviewer checks cho citation mismatch, missing evidence, weak-support high-confidence
- đo latency từng phase qua pipeline telemetry

## Evaluation approach v2

Sau khi có full-text grounding và deterministic validators:
- claim-to-evidence support scoring
- contradiction resolution scoring
- reviewer agreement with rule-based checks
- per-model comparison
