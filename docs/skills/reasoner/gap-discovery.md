# Skill: gap-discovery

## Goal
Tìm những câu hỏi còn bỏ ngỏ, tổ hợp chưa được thử, hoặc khu vực có tín hiệu quan trọng nhưng chưa có coverage đủ.

## Owner Agent
`reasoner`

## When To Use
- Nhiều findings raise limitations hoặc open questions
- Landscape có coverage không đồng đều
- User muốn future directions hoặc research ideas

## When Not To Use
- Topic còn quá non, chưa đủ evidence map để gọi là gap

## Inputs
- `findings`
- `questionsRaised?`
- `graphContext?`
- `priorInsights?`

## Procedure
1. Thu limitation statements và open questions.
2. Tìm các intersections A+B chưa được nghiên cứu đủ.
3. Kiểm tra graph xem đã có node/edge tương ứng chưa.
4. Viết gap dưới dạng cụ thể, action-oriented.
5. Nếu được, đề xuất next experiment hoặc next validation step.

## Evidence Requirements
- Gap phải được suy ra từ nhiều findings hoặc từ persistent absence trong graph.
- Không dùng imagination thuần túy.

## Output Contract
```json
{
  "type": "gap",
  "title": "There is limited evidence on reranking performance under continuously changing enterprise knowledge bases.",
  "summary": "Several findings evaluate static corpora, but none provide sustained evidence for dynamic document environments. This leaves a practical gap for teams deploying RAG over rapidly changing internal knowledge bases.",
  "confidence": 0.74,
  "evidenceRefs": ["f2", "f5", "f9"],
  "tags": ["rag", "dynamic-corpus", "evaluation-gap"]
}
```

## Quality Gates
- Gap phải cụ thể
- Có downstream utility
- Không generic kiểu "more research is needed"

## Failure Handling
- Nếu chỉ có weak signal, mark as tentative gap với confidence thấp.
