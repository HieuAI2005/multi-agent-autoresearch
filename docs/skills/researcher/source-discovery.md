# Skill: source-discovery

## Goal
Tìm tập nguồn ban đầu đủ rộng nhưng vẫn liên quan chặt tới topic để downstream triage hiệu quả.

## Owner Agent
`researcher`

## When To Use
- Bắt đầu research session mới
- Topic cần coverage nhiều nguồn khác nhau

## When Not To Use
- Đã có corpus curated sẵn
- Chỉ cần verify một claim rất cụ thể từ nguồn đã biết

## Inputs
- `topic`
- `keywords?`
- `maxSources?`
- `preferredProviders?`

## Procedure
1. Tạo query gốc từ topic.
2. Expand thêm 2-4 query biến thể có intent học thuật.
3. Chạy nhiều provider.
4. Gộp kết quả và deduplicate theo URL/title.
5. Giữ metadata về provider và năm xuất bản.

## Evidence Requirements
- Mỗi source phải có ít nhất title + URL.
- Ưu tiên source có abstract/snippet đủ dài để triage.

## Output Contract
```json
{
  "queries": ["rag optimization", "rag optimization survey"],
  "sources": [
    {
      "title": "Paper title",
      "url": "https://...",
      "snippet": "short abstract",
      "source": "arxiv"
    }
  ]
}
```

## Quality Gates
- Nguồn không rỗng
- Có tối thiểu 2 query variants nếu topic rộng
- Duplicate đã collapse

## Failure Handling
- Nếu provider chính fail, fallback sang provider khác.
- Nếu vẫn không có nguồn, chuyển `fallback-research-mode`.
