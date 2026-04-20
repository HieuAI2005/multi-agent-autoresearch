# Skill: task-decomposition

## Goal
Chia research objective lớn thành tập subtasks vừa đủ, rõ dependency, rõ owner, và có thể kiểm chứng đầu ra.

## Owner Agent
`orchestrator`

## When To Use
- Topic rộng hoặc mơ hồ
- Có nhiều output modes: findings, insights, report, code
- Cần chia phase để chạy song song hoặc review từng bước

## When Not To Use
- Task cực nhỏ, một bước là xong
- Chỉ cần gọi đúng một agent duy nhất với đầu vào rõ ràng

## Inputs
- `topic`
- `keywords?`
- `userGoal?`
- `availableAgents`
- `knownConstraints?`

## Procedure
1. Xác định research objective chính.
2. Xác định deliverables bắt buộc.
3. Tách các bước phụ thuộc tuần tự khỏi các bước có thể song song.
4. Gán mỗi subtask cho một agent phù hợp nhất.
5. Giới hạn số subtasks để tránh fragmentation.
6. Gắn `why` cho từng subtask.

## Evidence Requirements
- Subtasks phải bám vào objective hoặc deliverable thật.
- Mọi analysis/writing task phải có upstream source rõ ràng.

## Output Contract
```json
[
  {
    "title": "Survey retrieval approaches",
    "description": "Collect and summarize current retrieval strategies relevant to the topic.",
    "type": "research",
    "priority": 1,
    "assignedAgent": "researcher",
    "why": "Need a reliable evidence base before reasoning."
  }
]
```

## Quality Gates
- Không có subtask generic kiểu "analyze topic"
- Mỗi subtask có owner hợp lý
- Có ít nhất một critical-path task rõ ràng
- Không tạo subtask trùng chức năng

## Failure Handling
- Nếu topic quá mơ hồ, fallback thành 1 research subtask + 1 clarification note.
- Nếu parsing fail, tạo minimal plan gồm research -> reasoning -> review.

## Examples
- Topic: `RAG optimization for enterprise QA`
- Good subtask: `Evaluate retrieval bottlenecks across chunking, reranking, and embedding quality`
- Bad subtask: `Do more analysis`
