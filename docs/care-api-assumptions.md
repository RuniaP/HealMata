# Giả định API: Việc chăm sóc và bàn giao (Flow 11)

Backend (API_HANDOFF_FRONTEND) chưa có phần này; app chạy mock (`BACKEND_HAS.care = false`). Khi backend chốt: chỉnh `src/features/care/api/careApi.ts` rồi đổi cờ sang `true`. Lệnh ghi theo kiểu Flow 02: Bearer, `Idempotency-Key`, `expected_version` (OCC).

## Endpoint
| Việc | Giả định |
|---|---|
| Danh sách, chi tiết | `GET /profiles/{profileId}/care-tasks`, `GET .../care-tasks/{taskId}` |
| Người đủ điều kiện nhận việc | `GET /profiles/{profileId}/care-candidates` (người có quyền chia sẻ còn hiệu lực trên hồ sơ) |
| Tạo việc (chỉ chủ hồ sơ) | `POST .../care-tasks` `{title, note, due_at, invitee_id}` |
| Nhận, từ chối, hoàn tất, hủy | `POST .../care-tasks/{id}/accept`, `/decline`, `/complete`, `/cancel` với `{expected_version}` |
| Bàn giao | `POST .../{id}/handoff` `{expected_version, recipient_id, note}`; `POST .../{id}/handoff/accept`, `/handoff/decline` với `{expected_version}` |
| Phân công lại (chỉ chủ hồ sơ) | `POST .../{id}/reassign` `{expected_version, invitee_id}` |

Mọi lệnh trả lại `CareTaskDto` mới: `task_id`, `profile_id`, `profile_name`, `title`, `note`, `due_at`, `status` (`PENDING_ACCEPT`, `ACCEPTED`, `NEEDS_REASSIGN`, `COMPLETED`, `CANCELLED`), `version`, `owner`, `assignee`, `invited`, `handoff` (`sender`, `recipient`, `note`), `history[{at, text}]`, `timezone`, và **tính theo người gọi**: `my_role` (`OWNER`, `ASSIGNEE`, `INVITEE`, `HANDOFF_RECIPIENT`, `VIEWER`) và `allowed_actions` (`ACCEPT`, `DECLINE`, `COMPLETE`, `REQUEST_HANDOFF`, `ACCEPT_HANDOFF`, `DECLINE_HANDOFF`, `REASSIGN`, `CANCEL`). App chỉ bật hoặc tắt nút theo `allowed_actions`.

## Quy tắc server phải kiểm (app chỉ phản ánh)
- **Nhận, từ chối:** đúng người được mời, việc `PENDING_ACCEPT`; nhận cần người đó còn quyền (grant) với hồ sơ.
- **Hoàn tất, yêu cầu bàn giao:** đúng người hiện hành, việc `ACCEPTED`; bàn giao cần còn quyền, người mới khác người hiện hành, còn đủ quyền, và chưa có yêu cầu bàn giao đang chờ. Gửi yêu cầu **chưa chuyển** người hiện hành.
- **Chấp nhận bàn giao:** đúng người nhận mới, khác người hiện hành, còn quyền, có yêu cầu còn hiệu lực. Từ chối thì người hiện hành giữ nguyên.
- **Phân công lại:** chỉ chủ hồ sơ, việc `NEEDS_REASSIGN`, người mời phải còn quyền. **Hủy:** chỉ chủ hồ sơ, việc chưa kết thúc.
- Thứ tự lỗi: sai vai hoặc hết quyền → 403 `ACCESS_DENIED`; sai `expected_version` → 409 `VERSION_CONFLICT`; sai trạng thái → 409 `RESOURCE_STATE_CONFLICT`; dữ liệu sai → 422 `VALIDATION_FAILED`. Cùng `Idempotency-Key` trả lại kết quả cũ.
- **Quyền kết thúc** (chủ thu hồi hoặc người nhận rời): việc `ACCEPTED` hoặc `PENDING_ACCEPT` của người đó chuyển `NEEDS_REASSIGN`, yêu cầu bàn giao liên quan bị hủy, ghi vào `history`.
- Hoàn tất việc **không tạo** bản ghi thuốc hay số đo sức khỏe.
- Người hiện hành hoàn tất được cả khi offline: app gửi lệnh `complete` kèm `expected_version` đã thấy; nếu việc đã đổi thì server trả 409 và app đưa vào "Cần xem lại" (không ghi đè).

## Nhắc phối hợp (HM-SCR-48)
App chỉ lưu tùy chọn (lời mời nhận việc, việc sắp đến hạn, yêu cầu bàn giao, giờ yên tĩnh) trên máy, tách riêng với nhắc thuốc. Gửi thông báo phối hợp cần backend (đẩy thông báo hoặc API nhắc); chưa có nên chưa có thông báo thật.

## Mock và thử nghiệm
Người nhận việc của hồ sơ mình là người đang được chia sẻ (ví dụ Minh). Hồ sơ Dì Hoa (sau khi nhận lời mời và chủ xác nhận) có sẵn một việc mời bạn nhận, và thêm người chăm sóc Chị Lan để thử bàn giao. Trong màn chi tiết việc (chỉ khi chạy dev với mock) có các nút "Test: ..." giả lập người khác nhận, từ chối, hoàn tất, chấp nhận hoặc từ chối bàn giao.
