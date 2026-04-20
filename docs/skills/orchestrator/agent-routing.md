# Skill: agent-routing

## Goal
Chọn agent phù hợp nhất cho từng subtask dựa trên loại việc, evidence needs, và output format.

## Owner Agent
`orchestrator`

## When To Use
- Sau khi có subtasks
- Khi output type của task đã rõ
- Khi cần reroute do failure hoặc low confidence

## When Not To Use
- Khi chỉ có một agent có thể thực hiện task đó
- Khi task còn quá mơ hồ và chưa decomposition xong

## Inputs
- `subtask`
- `availableAgents`
- `sessionContext`
- `currentFindings?`
- `currentInsights?`

## Procedure
1. Xác định task class: research, reasoning, analysis, writing, coding, review.
2. Xác định task có cần evidence grounding, synthesis, hay validation.
3. Chọn primary agent.
4. Chọn fallback agent hoặc reviewer dependency nếu cần.
5. Ghi lại lý do route.

## Evidence Requirements
- Task cần external evidence phải route qua `researcher` trước.
- Task tạo insight phải có findings upstream.
- Task approve chất lượng phải route qua `reviewer`.

## Output Contract
```json
{
  "assignedAgent": "reasoner",
  "why": "Task requires multi-source synthesis and contradiction handling.",
  "fallbackAgent": "reviewer",
  "dependencies": ["researcher"]
}
```

## Quality Gates
- Chọn agent đúng chuyên môn
- Dependencies đúng thứ tự
- Có fallback nếu task quan trọng
- Không route review cho agent tự review output của mình

## Failure Handling
- Nếu không chắc, route theo conservative path: `researcher` -> `reasoner` -> `reviewer`.
