# Giả định API: Chuẩn bị, tham gia và tài liệu tư vấn (Flow 16)

Backend CHƯA có hợp đồng này. App chạy bằng mock (`BACKEND_HAS.consult = false`). Khi backend có endpoint, đổi cờ sang `true` và chỉnh `src/features/consult/api/consultApi.ts`.

Màn (prototype): s59 Chuẩn bị buổi tư vấn (+ popup HM-POP-19 chia sẻ và thu hồi packet), s60 Kiểm tra thiết bị, s61 Buổi tư vấn (tham gia và nối lại), s62 Sau buổi tư vấn, s63 Tài liệu tư vấn. Phía bác sĩ (doc03, doc05, doc06, doc07) không thuộc app người dùng.

## Bốn lớp riêng
Packet (dữ liệu chia sẻ), quyền tham gia, kết nối, xác nhận dịch vụ và tài liệu là các lớp độc lập. Kết thúc cuộc gọi **không** tự xác nhận dịch vụ; xác nhận dịch vụ **không** tự công bố tài liệu; tài liệu **không** tự sửa lịch thuốc hay dữ liệu sức khỏe.

## Endpoint giả định (đều theo `booking_id`)
| Việc | Giả định |
|---|---|
| Xem packet | `GET /bookings/{id}/packet` → `{booking_id, shared, version, scope[], report_ids[], shared_at, recipient_name}`; `scope` ⊂ `MEDICINE`, `HEALTH`, `REPORT` |
| Chia sẻ | `POST /bookings/{id}/packet/shares` `{scope, report_ids, expected_version}` (Idempotency-Key) → `PacketDto` |
| Thu hồi | `POST /bookings/{id}/packet/revocations` `{expected_version}` (Idempotency-Key) → `PacketDto` |
| Xem phiên | `GET /bookings/{id}/session` → `{booking_id, status, joined_at, ended_at, service_confirmed}`; `status`: `WAITING`, `CONNECTED`, `INTERRUPTED`, `ENDED` |
| Tham gia | `POST /bookings/{id}/session/join` (Idempotency-Key) → `SessionDto` |
| Nối lại | `POST /bookings/{id}/session/reconnect` → `SessionDto` |
| Kết thúc | `POST /bookings/{id}/session/leave` (Idempotency-Key) → `SessionDto` |
| Tài liệu | `GET /bookings/{id}/document` → `{booking_id, status, version, title, body, author_name, published_at, previous_versions}`; `status`: `NOT_PUBLISHED`, `PUBLISHED` |

Lịch (`BookingDto`) có thêm `patient_profile_id` (hồ sơ của người được tư vấn).

## Quy tắc server phải kiểm
- **Packet gắn với MỘT lịch**, có phiên bản riêng, không tạo quyền dài hạn cho hồ sơ. Chỉ bác sĩ được phân công cho lịch đó xem được packet đang hiệu lực. Mỗi lần chia sẻ hoặc thu hồi tăng `version`; chia sẻ lại **thay** phạm vi cũ.
- **Chia sẻ:** lịch phải `CONFIRMED` và phiên chưa `ENDED` (`RESOURCE_STATE_CONFLICT`, 409); `expected_version` khớp (`VERSION_CONFLICT`, 409); phạm vi không rỗng, không trùng nhóm, có `REPORT` thì phải có `report_ids` (`VALIDATION_FAILED`, 422). Chỉ **chủ hồ sơ** của người được tư vấn mới chia sẻ (`ACCESS_DENIED`, 403); app cũng ẩn phần này với người chăm sóc đặt hộ.
- **Thu hồi luôn được phép**, kể cả sau khi phiên kết thúc hoặc lịch bị hủy. Thu hồi khi chưa chia sẻ trả `RESOURCE_STATE_CONFLICT`.
- **Lịch bị hủy (Flow 15) thì quyền xem packet tự thu hồi** (server làm; mock tính khi đọc).
- **Tham gia** cần lịch `CONFIRMED` và phiên chưa `ENDED`. Tham gia lại khi `INTERRUPTED` là nối lại cùng phiên (giữ nguyên `joined_at`). Rời phiên hai lần không lỗi (idempotent); rời khi `WAITING` trả `RESOURCE_STATE_CONFLICT`.
- **Tài liệu:** người dùng chỉ thấy bản đã công bố; bản nháp không lộ (`title`/`body` rỗng khi `NOT_PUBLISHED`). Hiệu chỉnh sau công bố tăng `version` và bảo lưu bản cũ (`previous_versions`); bác sĩ phải nhập lý do (phía bác sĩ).
- Lệnh ghi gửi `Idempotency-Key` theo ý định (lịch + phiên bản packet + phạm vi); dùng lại khóa khi lỗi mạng/timeout, tạo khóa mới sau lỗi server đã rõ.

## Câu hỏi cần backend/BA chốt
1. **Báo cáo trong packet:** báo cáo đã lưu hiện chỉ nằm trên máy (Flow 12, xem `docs/reports-notes.md`). Để bác sĩ xem được, app phải tải nội dung báo cáo lên khi chia sẻ (hợp đồng cần trường snapshot) hoặc báo cáo phải chuyển về server. Hiện app chỉ gửi `report_ids`.
2. **Dữ liệu thuốc và sức khỏe trong packet:** giả định server tự dựng snapshot từ dữ liệu của hồ sơ tại thời điểm chia sẻ (thuốc hiện tại, ghi nhận sức khỏe 7 ngày).
3. **Cửa sổ tham gia:** prototype cho tham gia bất cứ lúc nào khi lịch đã xác nhận. Nếu cần giới hạn (ví dụ trước giờ hẹn 10 phút), server trả lỗi riêng và app thêm thông báo.
4. **Dịch vụ gọi hình:** chưa có (WebRTC hoặc nhà cung cấp). Màn s60 và s61 là mô phỏng; micro, camera chỉ là trạng thái trên máy, app không xin quyền hay thu âm, thu hình.

## Mock
- `consultMock` giữ packet, phiên, tài liệu theo `booking_id`, đọc lịch từ `bookingMock`.
- Công cụ thử (`api/devTools.ts`, chỉ khi `__DEV__` và mock): mô phỏng gián đoạn kết nối, bác sĩ xác nhận dịch vụ, công bố và hiệu chỉnh tài liệu. App người dùng không làm được các việc này.
- Tải tài liệu dùng khay chia sẻ của hệ điều hành dưới dạng văn bản (`.txt`), giống Flow 10 và Flow 12. Muốn tệp HTML hoặc PDF thật: dùng expo-print và expo-sharing rồi thay `shareDocumentText`.

## Liên quan
Phản ánh về buổi tư vấn hoặc tài liệu: các nút "Gửi phản ánh về buổi tư vấn" và "Phản ánh về tài liệu" mở biểu mẫu của Flow 17, xem `docs/support-api-assumptions.md`.
