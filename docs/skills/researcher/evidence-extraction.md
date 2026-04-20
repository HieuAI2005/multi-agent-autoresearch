# Skill: evidence-extraction

## Goal
Biến source text thành findings có cấu trúc, có trích dẫn và confidence hợp lý.

## Owner Agent
`researcher`

## When To Use
- Sau khi có nguồn đủ chất lượng
- Trước reasoning/writing/review

## When Not To Use
- Nguồn quá mỏng, chỉ có title
- Nguồn duplicate chưa collapse

## Inputs
- `source`
- `topic`
- `keywords?`

## Procedure
1. Đọc title, snippet, metadata.
2. Trích các claims có thể kiểm chứng.
3. Gắn evidence text cụ thể cho từng claim.
4. Viết summary 2-3 câu, không lặp title.
5. Nêu câu hỏi còn bỏ ngỏ.
6. Hạ confidence nếu evidence mỏng.

## Evidence Requirements
- Mỗi key finding phải có evidence text.
- Không tạo finding nếu không có gì để chứng minh.

## Output Contract
```json
{
  "title": "Cleaned title",
  "summary": "Two-sentence summary",
  "key_findings": [
    {
      "finding": "Chunking strategy improved recall in the reported benchmark.",
      "evidence": "The paper reports a 6.2 point recall increase on dataset X.",
      "confidence": 0.82
    }
  ],
  "questions_raised": ["Does this generalize to long-tail enterprise corpora?"]
}
```

## Quality Gates
- Không generic summary
- Evidence bám trực tiếp vào source text
- Confidence phản ánh strength của evidence

## Failure Handling
- Nếu không extract được finding hữu ích, return null thay vì bịa.
