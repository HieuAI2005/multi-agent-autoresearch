# Skill: contradiction-hunting

## Goal
Phát hiện và giải thích các kết quả mâu thuẫn giữa findings, thay vì bỏ qua hoặc average-out chúng.

## Owner Agent
`reasoner`

## When To Use
- Có claims trái chiều
- Confidence scores lệch mạnh giữa sources tương đồng
- Reviewer/Analyst báo anomaly

## When Not To Use
- Sources thực ra không nói về cùng điều kiện hoặc cùng đối tượng

## Inputs
- `findings`
- `graphContext?`
- `anomalySignals?`

## Procedure
1. Tìm cặp findings nói về cùng target nhưng khác conclusion.
2. Kiểm tra context: dataset, time, methodology, assumptions.
3. Diễn giải contradiction như boundary condition hoặc measurement issue.
4. Viết insight nêu rõ điều kiện khi bên A đúng và khi bên B đúng.

## Evidence Requirements
- Phải cite cả hai phía của mâu thuẫn.
- Không gọi là contradiction nếu thực ra khác setting.

## Output Contract
```json
{
  "type": "contradiction",
  "title": "Chunk overlap is beneficial in heterogeneous corpora but may hurt precision in homogeneous corpora.",
  "summary": "The apparent contradiction between the two findings is explained by corpus structure. One source evaluates mixed enterprise documents, where overlap preserves context, while the other uses homogeneous technical passages where overlap introduces redundant noise.",
  "confidence": 0.79,
  "evidenceRefs": ["f3", "f8"],
  "tags": ["chunking", "precision", "corpus-structure"]
}
```

## Quality Gates
- Có explanation cho contradiction
- Cite đủ hai phía
- Không tạo false contradiction

## Failure Handling
- Nếu context chưa đủ để resolve, output phải nêu unresolved conflict và hạ confidence.
