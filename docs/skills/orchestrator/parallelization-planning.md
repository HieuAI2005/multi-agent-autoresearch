# Skill: parallelization-planning

## Goal
Xác định subtasks nào có thể chạy song song mà không làm sai dependency hoặc tăng merge risk.

## Owner Agent
`orchestrator`

## When To Use
- Có từ 2 subtasks trở lên
- Có phase analysis/writing sau research
- Cần tối ưu latency

## When Not To Use
- Output của task B phụ thuộc trực tiếp vào task A
- Shared state quá nhạy hoặc merge cost cao hơn lợi ích song song

## Inputs
- `subtasks`
- `dependencyGraph?`
- `resourceConstraints?`

## Procedure
1. Đánh dấu critical path.
2. Tìm task có input độc lập.
3. Group thành các execution waves.
4. Đảm bảo merge point rõ ràng.
5. Định nghĩa condition để bước sau được mở.

## Evidence Requirements
- Mọi quyết định chạy song song phải chỉ ra input nào đã đủ độc lập.

## Output Contract
```json
{
  "waves": [
    ["researcher"],
    ["analyst", "graph-builder"],
    ["reasoner", "writer"],
    ["reviewer"]
  ],
  "criticalPath": ["researcher", "reasoner", "reviewer"]
}
```

## Quality Gates
- Không có dependency ẩn giữa các task cùng wave
- Merge point rõ ràng
- Critical path ngắn hơn hoặc bằng kế hoạch tuần tự

## Failure Handling
- Nếu không chắc dependency, chuyển task về tuần tự.
