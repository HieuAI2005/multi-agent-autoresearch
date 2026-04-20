# Skill: cross-paper-synthesis

## Goal
Tổng hợp nhiều findings để tạo insight cấp cao hơn, có giá trị hơn việc đọc từng source riêng lẻ.

## Owner Agent
`reasoner`

## When To Use
- Có nhiều findings cùng domain hoặc cùng problem
- Có dấu hiệu complementarity hoặc context-specific differences

## When Not To Use
- Chỉ có một finding
- Findings quá rời rạc, không có điểm giao nhau

## Inputs
- `findings`
- `graphContext?`
- `topic?`

## Procedure
1. Nhóm findings theo problem, method, dataset, hoặc claim pattern.
2. Tìm điểm giống, khác, và điều kiện làm kết quả đổi hướng.
3. Viết insight ở cấp pattern, không phải paraphrase từng finding.
4. Gắn ít nhất 2 evidence refs.
5. Hạ confidence nếu connection còn yếu.

## Evidence Requirements
- Tối thiểu 2 findings được cite.
- Insight phải chỉ ra relationship rõ ràng giữa các findings.

## Output Contract
```json
{
  "type": "synthesis",
  "title": "Reranking helps most when base retrieval quality is already above a threshold.",
  "summary": "Across multiple findings, reranking improves final answer quality only when initial retrieval recall is already adequate. In weaker retrieval settings, gains are inconsistent because noisy candidate sets limit the reranker's leverage.",
  "confidence": 0.83,
  "evidenceRefs": ["f1", "f2", "f7"],
  "tags": ["rag", "reranking", "retrieval"]
}
```

## Quality Gates
- Không chỉ là list những gì papers nói
- Có pattern hoặc mechanism rõ ràng
- Có từ 2 refs trở lên

## Failure Handling
- Nếu không có pattern đủ mạnh, return no insight thay vì ép tạo.
