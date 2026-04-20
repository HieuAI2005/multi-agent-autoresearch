# ORIN Agent Skill System & Development Roadmap

## 1. Mục tiêu

Biến ORIN từ một multi-agent pipeline theo kiểu prompt orchestration thành một hệ thống agentic research platform có:
- Agent chuyên môn rõ ràng, có skill activation logic riêng
- Bộ `SKILL.md` riêng cho từng Agent, tối ưu theo vai trò như Claude/Codex skills
- Memory + evidence + quality gates nhất quán
- Có thể mở rộng dần từ MVP sang production system

## 2. Nhận định hiện trạng

Project hiện đã có nền tảng tốt:
- Backend Express + TypeScript
- Frontend Next.js với SSE streaming
- Research pipeline đa giai đoạn
- Knowledge Hub dùng PostgreSQL + pgvector + Redis
- Một số skill code-level đã tồn tại trong `src/agents/skills/*`
- Prompt docs cho từng agent đã có trong `docs/agent-prompts/*`

Nhưng còn thiếu các thành phần cốt lõi sau:
- Chưa có chuẩn chung cho skill metadata, activation, contracts, quality gates
- Chưa có `SKILL.md` theo chuẩn role-specific cho từng agent
- Chưa có skill registry / loader / router
- Nhiều năng lực vẫn nằm ở 1 prompt lớn thay vì kỹ năng nhỏ, có thể tái sử dụng
- Thiếu evaluation framework để biết skill nào thực sự tốt hơn

## 3. Tư duy thiết kế Skill System

### 3.1 Định nghĩa Skill

Một `Skill` không chỉ là prompt. Nó phải là một capability unit có đầy đủ:
- Identity: tên skill, agent owner, version
- Purpose: khi nào dùng, để làm gì
- Activation rules: điều kiện kích hoạt
- Input contract: dữ liệu đầu vào bắt buộc / optional
- Procedure: checklist hoặc reasoning pattern
- Output contract: schema đầu ra chuẩn
- Quality gates: tiêu chí pass/fail
- Failure policy: fallback nếu thiếu evidence / thiếu data / lỗi parsing
- Tool policy: skill được phép dùng search / graph / memory / codegen gì
- Evaluation cases: ví dụ pass/fail để benchmark

### 3.2 Skill = Prompt + Policy + Contract + Evaluator

Mỗi skill nên được xem là 4 lớp:
1. `Instruction layer`: prompt/chỉ dẫn
2. `Execution layer`: code/tool gọi ra ngoài
3. `Validation layer`: schema + checks
4. `Learning layer`: benchmark + feedback + refinement

### 3.3 Phân biệt Agent và Skill

- `Agent` là vai trò chuyên môn ổn định: Orchestrator, Researcher, Reasoner...
- `Skill` là năng lực cụ thể agent có thể kích hoạt tùy nhiệm vụ
- Một agent có 5-15 skills
- Một task lớn sẽ được solve bằng nhiều skills nối tiếp hoặc song song

## 4. Kiến trúc Skill System đề xuất

### 4.1 Cấu trúc thư mục

```text
/docs
  /skills
    /orchestrator
      SKILL.md
      task-decomposition.md
      routing.md
      recovery-planning.md
    /researcher
      SKILL.md
      source-discovery.md
      source-triage.md
      evidence-extraction.md
      citation-grounding.md
    /reasoner
      SKILL.md
      contradiction-hunting.md
      gap-discovery.md
      cross-paper-synthesis.md
      transfer-analysis.md
      temporal-analysis.md
      failure-analysis.md
    /writer
      SKILL.md
      literature-review.md
      executive-brief.md
      insight-report.md
    /reviewer
      SKILL.md
      claim-verification.md
      citation-audit.md
      logical-consistency.md
      quality-gating.md
    /coder
      SKILL.md
      code-generation.md
      test-generation.md
      bug-fixing.md
      security-review.md
    /analyst
      SKILL.md
      benchmark-comparison.md
      metric-normalization.md
      trend-analysis.md
      anomaly-detection.md
/src
  /skills
    registry.ts
    types.ts
    loader.ts
    evaluator.ts
    policies.ts
```

### 4.2 Mỗi `SKILL.md` tổng sẽ chứa

- Agent mission
- Default operating principles
- Skill inventory
- Decision tree chọn skill
- Tool usage policy
- Escalation rules
- Memory write/read rules
- Anti-patterns cần tránh
- Output standards

### 4.3 Mỗi skill file chi tiết sẽ chứa

- Skill name
- Goal
- When to use
- When NOT to use
- Required inputs
- Procedure
- Evidence requirements
- Output schema
- Quality checklist
- Failure handling
- 2-5 worked examples

## 5. Bộ Skill khuyến nghị cho từng Agent

### 5.1 Orchestrator

Mục tiêu: điều phối đúng người, đúng việc, đúng thứ tự.

Skill set đề xuất:
- `task-decomposition`
- `agent-routing`
- `critical-path-planning`
- `parallelization-planning`
- `retry-and-recovery`
- `confidence-based-escalation`
- `session-synthesis`
- `knowledge-reuse-decision`

### 5.2 Researcher

Mục tiêu: tìm nguồn tốt, đọc đúng, trích evidence sạch.

Skill set đề xuất:
- `query-expansion`
- `source-discovery`
- `source-quality-scoring`
- `duplicate-collapse`
- `evidence-extraction`
- `citation-grounding`
- `author-and-venue-analysis`
- `methodology-tagging`
- `fallback-research-mode`

### 5.3 Reasoner

Mục tiêu: tạo deep insight có chứng cứ, không generic.

Skill set đề xuất:
- `cross-paper-synthesis`
- `contradiction-hunting`
- `gap-discovery`
- `cross-domain-transfer`
- `temporal-analysis`
- `failure-analysis`
- `hypothesis-generation`
- `evidence-strength-estimation`
- `novelty-ranking`

### 5.4 Writer

Mục tiêu: biến findings + insights thành output hữu ích cho từng audience.

Skill set đề xuất:
- `literature-review-writing`
- `executive-brief-writing`
- `deep-insights-report-writing`
- `citation-formatting`
- `audience-adaptation`
- `structure-planning`
- `claim-cautiousness`

### 5.5 Reviewer

Mục tiêu: bắt lỗi factual, logic, citation, completeness.

Skill set đề xuất:
- `claim-verification`
- `citation-audit`
- `confidence-calibration`
- `logical-fallacy-detection`
- `completeness-review`
- `genericness-detection`
- `quality-gate-decision`

### 5.6 Coder

Mục tiêu: biến research thành code thực dụng, testable, production-friendly.

Skill set đề xuất:
- `implementation-planning`
- `code-generation`
- `test-generation`
- `bug-fixing`
- `security-review`
- `api-design`
- `refactor-for-maintainability`
- `benchmark-harness-generation`

### 5.7 Analyst

Mục tiêu: chuẩn hóa metrics, so sánh approach, tìm pattern định lượng.

Skill set đề xuất:
- `metric-normalization`
- `benchmark-comparison`
- `dataset-aware-comparison`
- `trend-analysis`
- `anomaly-detection`
- `visualization-spec-generation`
- `uncertainty-reporting`

## 6. Chuẩn file `SKILL.md`

Template tổng quát cho mỗi Agent:

```md
# <AGENT_NAME> SKILL.md

## Mission
## Default Behavior
## Decision Priorities
## Skill Inventory
## Skill Selection Rules
## Tool Usage Policy
## Memory Policy
## Output Standards
## Escalation Rules
## Anti-Patterns
## Evaluation Notes
```

Template cho skill chi tiết:

```md
# Skill: <skill-name>

## Goal
## Owner Agent
## When To Use
## When Not To Use
## Inputs
## Procedure
## Evidence Requirements
## Output Contract
## Quality Gates
## Failure Handling
## Examples
```

## 7. Cơ chế runtime đề xuất

### 7.1 Skill Registry

Thêm 1 registry trong code để ánh xạ:
- agent -> available skills
- skill -> metadata
- skill -> validator
- skill -> evaluator

Ví dụ type:

```ts
export interface AgentSkillSpec {
  id: string;
  agent: "orchestrator" | "researcher" | "reasoner" | "writer" | "reviewer" | "coder" | "analyst";
  version: string;
  description: string;
  triggers: string[];
  requiredInputs: string[];
  outputSchema: string;
  qualityChecks: string[];
  fallbackSkillIds?: string[];
}
```

### 7.2 Skill Selection Flow

1. Orchestrator phân loại task intent
2. Xác định phase hiện tại
3. Chọn agent phù hợp
4. Agent chọn skill phù hợp nhất theo trigger + available context
5. Chạy skill
6. Validate output
7. Reviewer hoặc internal validator gate kết quả
8. Ghi memory nếu pass

### 7.3 Quality Gate

Mỗi output từ skill cần qua 3 lớp:
- schema valid?
- đủ evidence?
- đủ utility / không generic?

Nếu fail:
- retry cùng skill với tighter instructions
- fallback sang skill khác
- escalate lên orchestrator

## 8. Roadmap triển khai đề xuất

### Phase 0 — Audit & chuẩn hóa nền (3-5 ngày)
- Audit tất cả agents hiện tại
- Chốt schema chung cho finding/insight/report/review
- Sửa lỗi coder agent đang broken
- Thống nhất ngôn ngữ prompt
- Chuẩn hóa naming cho agents, skills, outputs

Deliverables:
- `docs/planning/AGENT_SKILL_SYSTEM_ROADMAP.md`
- `src/skills/types.ts`
- `src/skills/registry.ts`
- fix coder agent

### Phase 1 — Viết `SKILL.md` cho toàn bộ agents (5-7 ngày)
- Tạo `docs/skills/<agent>/SKILL.md` cho 7 agents
- Viết 3-5 core skills chi tiết cho mỗi agent
- Định nghĩa examples + anti-patterns

Deliverables:
- full docs skill library v1

### Phase 2 — Runtime Skill Registry (5-8 ngày)
- Implement skill metadata loader
- Skill selection utilities
- Output validators
- Internal scoring hooks

Deliverables:
- `src/skills/loader.ts`
- `src/skills/evaluator.ts`
- integration với orchestrator

### Phase 3 — Grounded Research Upgrade (7-10 ngày)
- Source quality scoring
- Citation grounding
- Evidence span extraction
- Better research-to-insight traceability

Deliverables:
- Researcher v2
- Reviewer quality gates v2
- insight trace graph

### Phase 4 — True Agentic Execution (10-15 ngày)
- Task queue thật
- Worker execution per agent
- Retry/backoff
- skill-level telemetry
- session replay

Deliverables:
- production-style orchestration core

### Phase 5 — Evaluation & Optimization Loop (ongoing)
- Golden tasks benchmark set
- Compare skill versions
- Cost/latency/quality dashboard
- automatic prompt/policy regression checks

## 9. Thứ tự ưu tiên thực tế

Nếu muốn đi nhanh nhưng vẫn đúng hướng, nên làm theo thứ tự sau:
1. Fix core bugs + chuẩn hóa schema
2. Viết `SKILL.md` cho từng agent
3. Xây skill registry tối thiểu
4. Nâng cấp Researcher + Reviewer để grounding tốt hơn
5. Nâng cấp Orchestrator để route theo skill
6. Sau đó mới build queue/worker architecture thật

## 10. Khuyến nghị thực thi ngay

Bước hợp lý nhất để bắt đầu ngay trong repo này là:
- Tạo bộ `SKILL.md` cho từng agent
- Tạo `src/skills/types.ts` và `src/skills/registry.ts`
- Refactor prompts hiện tại để map về skill names
- Chọn 3 agent quan trọng nhất làm trước: `orchestrator`, `researcher`, `reasoner`

Lý do:
- Đây là 3 agent tạo ra chất lượng lõi của hệ thống
- Nếu 3 agent này mạnh, các agent còn lại sẽ dễ tối ưu hơn
- Nó tạo nền để scale toàn hệ mà không phải rewrite prompt logic sau này

## 11. Đề xuất phiên bản v1 cho từng agent

Nên bắt đầu với số lượng skills vừa phải:
- Orchestrator: 5 skills
- Researcher: 6 skills
- Reasoner: 6 skills
- Reviewer: 5 skills
- Writer: 4 skills
- Coder: 5 skills
- Analyst: 4 skills

Tổng: khoảng 35 skills ở v1 là hợp lý.

## 12. Definition of Done

Hệ `Agent Skill System v1` được coi là hoàn thành khi:
- Mỗi agent có `SKILL.md` riêng
- Mỗi agent có ít nhất 3 core skill docs chi tiết
- Có skill registry trong code
- Orchestrator route được theo skill metadata
- Researcher và Reasoner outputs có quality gates
- Reviewer có thể fail một output dựa trên policy rõ ràng
- Có benchmark set để test ít nhất 10 research topics chuẩn
