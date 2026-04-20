# ORIN Core Technical Audit

## Scope
Đánh giá core backend và thuật toán hiện tại trước khi đầu tư thêm vào frontend/CLI.

Các trục đánh giá:
- Thuật toán / reasoning quality
- Backend architecture
- Benchmark readiness
- Độ chính xác, hallucination risk, latency
- Điểm mạnh, điểm yếu, hạn chế và hướng phát triển

## Executive Summary

ORIN hiện là một backend research orchestration MVP khá tốt về cấu trúc hệ thống, nhưng chưa phải là một research engine đã được kiểm chứng chất lượng theo kiểu production-grade.

Điểm mạnh lớn nhất:
- Có pipeline nhiều vai trò rõ ràng
- Có Knowledge Hub và graph foundation
- Có review phase riêng
- Có khả năng degrade gracefully khi DB/Redis/search unavailable
- Có UI streaming và API khá đầy đủ

Điểm yếu lớn nhất:
- Hầu hết "intelligence" hiện vẫn là prompt orchestration hơn là algorithmic multi-step reasoning thật
- Thiếu benchmark framework cho accuracy, hallucination, grounding, citation fidelity, latency
- Reviewer hiện vẫn là LLM-as-judge, chưa có deterministic validators mạnh
- Researcher chủ yếu dựa vào snippet/abstract, chưa có ingestion sâu toàn văn bản
- Orchestrator chưa dùng runtime skill routing, queue, retry policy thực sự

Kết luận ngắn:
- Backend có nền để phát triển mạnh
- Thuật toán cần được "instrumented" và "measured" trước khi tiếp tục scale UX
- Nên ưu tiên research quality + evaluation trước frontend/CLI polish

## 1. Thuật toán hiện tại đang làm tốt gì

### 1.1 Research retrieval orchestration
- `researcher.ts` có cascade search thực tế qua arXiv, Tavily, Semantic Scholar, DuckDuckGo
- Có query expansion cơ bản
- Có deduplication theo URL
- Có source quality scoring module ở `src/agents/skills/researcher/source-quality.ts`

Đánh giá:
- Tốt hơn nhiều repo demo chỉ gọi 1 web API
- Chưa đủ tốt để gọi là evidence-grade retrieval

### 1.2 Reasoning strategy decomposition
- `reasoner.ts` định nghĩa rõ 6 reasoning strategies
- Có rank/filter insights
- Có graph context enrichment
- Có separate knowledge gap generation

Đánh giá:
- Đây là phần conceptually mạnh nhất của hệ thống
- Nhưng hiện tại implementation vẫn là 1 comprehensive LLM prompt chính, chưa phải multi-step reasoning pipeline thực thụ

### 1.3 Review phase
- Có `reviewInsights`, `reviewFinding`, `verifyCitation`, `reviewCodeQuality`
- Orchestrator chạy reviewer trước khi finalize session
- Có `selfReview()` để loại insight yếu/generic

Đánh giá:
- Tốt hơn hệ không có QA layer
- Nhưng reviewer hiện vẫn chưa đủ cứng để chống hallucination nặng

### 1.4 Graceful degradation
- DB, Redis, Embeddings, Search đều có fallback path
- Điều này tốt cho dev velocity và demo stability

Đánh giá:
- Tốt cho MVP
- Nhưng cũng làm mờ ranh giới giữa "system healthy" và "system silently degraded"

## 2. Thuật toán hiện tại còn yếu ở đâu

### 2.1 Grounding yếu ở lớp Researcher
Mức độ rủi ro: High

Vấn đề:
- `researcher.ts` chủ yếu summarize từ `snippet`/preview, không đọc toàn văn source
- Nếu snippet quá ngắn nhưng model vẫn sinh `key_findings`, hệ thống có nguy cơ tạo structured hallucination
- Confidence mặc định khá static (`0.7`) ở finding level

Tác động:
- Findings có thể có format đẹp nhưng nền bằng chứng mỏng
- Reasoner và Writer sẽ khuếch đại sai số này downstream

### 2.2 Reasoner chưa phải reasoning engine thật
Mức độ rủi ro: High

Vấn đề:
- Dù có 6 chiến lược, phần generate insight chủ yếu là một lần gọi LLM với prompt lớn
- Ranking hiện dùng heuristic đơn giản: confidence * novelty * evidence multiplier
- Duplicate detection chỉ dựa vào similarity từ title
- Trend detection hiện keyword-based ở `identifyResearchTrends()`

Tác động:
- Insight chất lượng phụ thuộc mạnh vào model output stability
- Khó kiểm soát hallucination hoặc genericness một cách ổn định

### 2.3 Reviewer là LLM judge, thiếu deterministic guardrails
Mức độ rủi ro: High

Vấn đề:
- `reviewInsights()` và `verifyCitation()` tiếp tục gọi LLM để đánh giá LLM output
- Chưa có deterministic checks mạnh như:
  - evidence ref existence validation trước khi judge
  - claim span overlap checks
  - unsupported claim detector theo rules
  - contradiction verifier bằng graph/rules

Tác động:
- Có nguy cơ "hallucination reviewing hallucination"
- Approved score chưa đáng dùng như metric production

### 2.4 Orchestrator chưa có adaptive control loop
Mức độ rủi ro: Medium-High

Vấn đề:
- Orchestration hiện vẫn là code-driven phase pipeline, chưa phải task queue động
- Retry logic thực tế gần như chưa có ở cấp agent output
- Không có dynamic rerouting dựa trên benchmark score hoặc real confidence calibration

Tác động:
- Hệ ổn với luồng chuẩn, nhưng chưa chịu tải tốt khi chất lượng output dao động hoặc tools lỗi từng phần

### 2.5 Knowledge Hub chưa đóng vai trò học tập mạnh
Mức độ rủi ro: Medium

Vấn đề:
- Hub hiện lưu findings/insights/search graph tốt ở mức structure
- Nhưng chưa có:
  - feedback loop từ reviewer score sang re-ranking
  - session-to-session improvement
  - benchmark artifact storage
  - failure case memory

Tác động:
- Memory đang là archive/search nhiều hơn là learning system

## 3. Backend đang làm tốt gì

### 3.1 API + SSE architecture
- API khá đầy đủ cho research jobs, sessions, events, hub stats, graph
- SSE stream cho agent progress là lựa chọn đúng
- Request logging và job persistence Redis đã có nền

### 3.2 TypeScript domain modeling
- `src/types.ts` bao quát tương đối đầy đủ Finding, Insight, Graph, Task
- Có nền tốt để thêm evaluation artifacts sau này

### 3.3 Storage architecture hợp lý cho research system
- PostgreSQL + pgvector + Redis là stack đúng hướng
- Có thể scale thành memory/search/evaluation backend tốt hơn nếu đầu tư thêm

## 4. Backend còn thiếu gì

### 4.1 Observability thiếu chiều sâu
Chưa có metric rõ cho:
- latency per agent
- token/cost per stage
- failure reasons per phase
- fallback frequency
- parse failure rate
- grounding coverage

### 4.2 Background execution chưa đủ production
- job queue chủ yếu in-memory + Redis persistence nhẹ
- chưa có worker isolation
- chưa có dead-letter / retry queue
- chưa có idempotent task execution rõ ràng

### 4.3 Health model chưa phân biệt degraded mode
- Nhiều phần fail silently rồi fallback
- Cần phân loại `healthy`, `degraded`, `offline`

## 5. Benchmark hiện trạng

### 5.1 Cái đang có
- Unit tests cho events và llm client basics
- API tests đo endpoint reachability
- E2E smoke tests đo "pipeline chạy được hay fail gracefully"

### 5.2 Cái chưa có nhưng rất cần
- benchmark accuracy theo topic set
- citation grounding benchmark
- hallucination benchmark
- latency benchmark theo phase
- benchmark variance theo model/provider
- deterministic regression suite cho quality

## 6. Chỉ số nên đo trước khi làm frontend/CLI tiếp

### 6.1 Accuracy / usefulness
Định nghĩa thực dụng cho ORIN:
- `finding_precision`: tỷ lệ key findings thực sự được support bởi source snippet/text
- `insight_support_rate`: tỷ lệ insights có evidence refs hợp lệ và support đủ mạnh
- `review_agreement_rate`: reviewer verdict có khớp deterministic checks không
- `task_completion_quality`: session có ra được output hữu ích theo rubric không

### 6.2 Hallucination / grounding
- `unsupported_claim_rate`
- `citation_mismatch_rate`
- `fabricated_source_rate`
- `generic_insight_rate`
- `fallback_without_label_rate`

### 6.3 Latency
- `time_to_first_event`
- `time_to_first_finding`
- `research_phase_ms`
- `reasoning_phase_ms`
- `review_phase_ms`
- `end_to_end_session_ms`

### 6.4 Reliability
- `json_parse_failure_rate`
- `provider_failure_rate`
- `retry_success_rate`
- `degraded_mode_rate`

## 7. Hạn chế cốt lõi hiện nay

### Hạn chế 1: Không có full-document ingestion
Đây là giới hạn lớn nhất cho research accuracy.

### Hạn chế 2: Reviewer chưa phải authority thực sự
LLM judge là hữu ích, nhưng không đủ để coi là ground-truth gate.

### Hạn chế 3: Reasoning ranking còn heuristic đơn giản
Cần scoring tốt hơn dựa trên evidence graph và contradiction resolution strength.

### Hạn chế 4: Chưa có benchmark suite để chứng minh hệ đang tiến bộ
Nếu không có benchmark, mọi cải tiến sẽ chủ yếu cảm tính.

## 8. Ưu tiên phát triển đề xuất

### Priority 1 — Grounding & evaluation
- Build benchmark suite backend-first
- Add deterministic validators cho citations, evidence refs, parse quality
- Add metrics logging per phase

### Priority 2 — Researcher quality upgrade
- Ingest full source content khi có thể
- Separate source discovery / triage / extraction / grounding rõ hơn
- Calibrate finding confidence tốt hơn

### Priority 3 — Reasoner quality upgrade
- Tách strategy execution thành multi-step flow
- Better evidence graph scoring
- Replace keyword temporal logic bằng richer analysis

### Priority 4 — Reviewer hardening
- Rule-based validators trước khi gọi LLM judge
- Add unsupported claim detector
- Add citation existence + coverage checks

### Priority 5 — Runtime orchestration
- skill routing thực tế
- retry/backoff policy
- worker queue thật

## 9. Recommendation before frontend/CLI work

Không nên ưu tiên polish frontend/CLI trước khi làm ít nhất 3 việc sau:
1. benchmark harness backend
2. grounding/citation validators
3. latency and quality telemetry

Nếu không, bạn sẽ có UI đẹp hơn cho một core chưa đo được chất lượng.
