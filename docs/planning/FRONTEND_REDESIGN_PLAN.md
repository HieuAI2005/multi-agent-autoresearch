# Frontend Redesign Plan — ORIN Research Cockpit

## 1. Mục tiêu

Thiết kế lại frontend `/chat` để phản ánh đúng bản chất sản phẩm:
- Không chỉ là chat app
- Mà là một multi-agent research cockpit
- Có thể hiển thị live progress, findings, insights, review quality, session memory

## 2. Thiết kế hiện tại chưa khớp ở đâu

Frontend hiện tại đang tối ưu cho:
- terminal chat feel
- command-driven interaction
- lightweight dev UX

Nhưng backend hiện đã có nhiều năng lực hơn:
- sessions
- knowledge hub stats
- SSE agent activity
- review/quality signals
- benchmark/telemetry groundwork
- graph and insight-oriented outputs

Vì vậy UI mới phải chuyển từ `chat-first terminal` sang `research cockpit + chat workspace`.

## 3. Direction mới

### 3.1 Product metaphor

Chọn metaphor: `Research Cockpit`

Tức là giao diện phải cho cảm giác:
- đang điều hành một research run
- thấy được đội agents đang làm gì
- thấy kết quả không chỉ dưới dạng messages mà còn dưới dạng structured artifacts
- có thể replay và đánh giá session cũ

### 3.2 Visual language

Phong cách đề xuất:
- `Editorial + Systems UI`
- tối, nhưng không kiểu terminal đen phẳng
- có layer, gradient, texture nhẹ, khối thông tin rõ
- monospace chỉ dùng cho metrics, labels kỹ thuật, commands
- nội dung chính nên dùng font dễ đọc hơn, có phân cấp thị giác mạnh hơn

### 3.3 Layout mới

Ba cột ở desktop:

1. `Session Rail`
- logo / product identity
- quick actions
- recent sessions
- hub snapshot

2. `Research Workspace`
- hero/empty state
- chat + current run summary
- result tabs: `Conversation`, `Findings`, `Insights`, `Report`

3. `Live Activity Rail`
- current phase
- agent cards/timeline
- review score
- grounding/quality indicators
- telemetry snapshot

Mobile:
- session rail và activity rail chuyển thành drawers / sheets
- workspace giữ làm primary view

## 4. Information Architecture

### Persistent information
- Current session title
- Current phase
- Primary CTA
- Input area

### Secondary information
- Knowledge hub stats
- Session history
- Agent details
- Review metrics

### Deep artifacts
- Findings list
- Insights list
- Report markdown
- Later: graph view

## 5. UX states cần có

### State A: Empty
- Hero mạnh hơn hiện tại
- 3-4 suggested starting actions
- Product promise rõ ràng

### State B: Running
- Agent rail sống động
- phase progress rõ
- current run summary
- interim findings / insights highlights

### State C: Completed
- tabs cho findings / insights / report
- review quality panel
- CTA để reuse / rerun / refine

### State D: Replay
- mở lại session cũ với artifacts đầy đủ
- xem agent timeline đã chạy

## 6. Components nên giữ / refactor / thay mới

### Giữ và refactor
- `Sidebar`
- `SessionList`
- `AgentActivityFeed`
- `InputBar`
- `CommandPalette`

### Giữ gần như nguyên
- `useSSEStream`
- `useChatState`
- `chat-api`

### Thay mới hoặc thêm mới
- `ResearchCockpitShell`
- `WorkspaceHero`
- `WorkspaceTabs`
- `QualityPanel`
- `SessionOverviewCard`
- `HubSnapshotCard`
- `TelemetryPanel`
- `FindingsPanel`
- `InsightsPanel`

## 7. Tab model đề xuất

Trong workspace chính:
- `Conversation`
- `Findings`
- `Insights`
- `Report`

V1 có thể dùng mock / placeholder data cho `Findings`, `Insights`, `Report` nếu backend chưa expose đầy đủ endpoint.

## 8. Visual tokens đề xuất

### Colors
- nền chính: warm graphite / charcoal
- surface: layered stone / slate tones
- accent chính: burnt orange / signal amber
- accent phụ cho agents: giữ mapping hiện tại nhưng tinh chỉnh saturation

### Typography
- heading: expressive serif hoặc sans cá tính
- body: readable sans
- data labels / metrics / commands: monospace

### Motion
- stagger reveal khi vào page
- phase bar animation có chủ đích
- agent cards có pulse rất nhẹ

## 9. Nguyên tắc thiết kế riêng cho ORIN

- Không giả vờ là generic chatbot
- Multi-agent phải nhìn thấy được
- Chất lượng output phải nhìn thấy được
- Session artifacts phải được ưu tiên hơn raw messages khi run hoàn tất
- Chat vẫn quan trọng nhưng không được chiếm hết hierarchy

## 10. Lộ trình code

### Step 1
- scaffold shell mới
- thêm right rail
- thêm hero và tab bar

### Step 2
- polish visual system trong `globals.css`
- refactor sidebar và agent rail

### Step 3
- bind findings / insights / telemetry thật
- thêm quality panel

### Step 4
- responsive polish
- microinteraction polish
