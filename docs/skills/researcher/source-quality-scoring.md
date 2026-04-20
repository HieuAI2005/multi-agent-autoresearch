# Skill: source-quality-scoring

## Goal
Ưu tiên và lọc nguồn dựa trên chất lượng thay vì chỉ relevance bề mặt.

## Owner Agent
`researcher`

## When To Use
- Sau source discovery
- Trước evidence extraction hàng loạt

## When Not To Use
- Tập nguồn đã curated thủ công và verified

## Inputs
- `sources` hoặc `findings`
- `topic?`

## Procedure
1. Score theo venue credibility.
2. Score theo recency.
3. Score theo methodology indicators.
4. Score theo citation metadata nếu có.
5. Gắn recommendation: `include`, `prefer`, `skip`.

## Evidence Requirements
- Lý do score phải giải thích được ở breakdown.

## Output Contract
```json
{
  "overall": 8,
  "venue": 3,
  "recency": 2,
  "methodology": 2,
  "citations": 1,
  "recommendation": "include",
  "tier": "A"
}
```

## Quality Gates
- Score nằm trong range chuẩn
- Có breakdown human-readable
- Không over-score nguồn web chung chung

## Failure Handling
- Nếu thiếu metadata, hạ confidence của scoring và dùng conservative recommendation.
