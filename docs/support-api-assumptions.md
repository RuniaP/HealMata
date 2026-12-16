# Giả định API: Phản ánh, hỗ trợ và kháng nghị (Flow 17)

Backend CHƯA có hợp đồng này. App chạy bằng mock (`BACKEND_HAS.support = false`). Khi backend có endpoint, đổi cờ sang `true` và chỉnh `src/features/support/api/supportApi.ts`.

Màn (prototype): s64 Gửi phản ánh (+ popup xem lại), s65 Theo dõi và bổ sung (danh sách ca và chi tiết ca), s65-appeal Kháng nghị quyết định. Phía nhân viên (ops10 phân tuyến, ops10-review quyết định) và phía bác sĩ (doc09) không thuộc app người dùng.

Lối vào: Trợ giúp ("Gửi phản ánh", "Yêu cầu của tôi"), chi tiết lịch ("Gửi phản ánh về lịch"), Theo dõi hoàn tiền ("Cần hỗ trợ"), Sau buổi tư vấn ("Gửi phản ánh về buổi tư vấn"), Tài liệu tư vấn ("Phản ánh về tài liệu"). Các lối vào từ lịch điền sẵn mã lịch làm tham chiếu và gợi ý nhóm (hoàn tiền: Thanh toán; buổi tư vấn, lịch: Kỹ thuật; tài liệu: Chuyên môn); người dùng vẫn đổi được.

## Nguyên tắc
Tiếp nhận chưa là kết luận. Quyết định biện pháp chưa chứng minh hoàn tiền hoặc hiệu chỉnh tài liệu đã hoàn tất: app chỉ hiện "Đang chờ Finance xử lý yêu cầu hoàn", "Đang chờ bác sĩ review hiệu chỉnh"..., và dặn người dùng xem kết quả thật ở màn Hoàn tiền hoặc Tài liệu của lịch.

## Endpoint giả định
| Việc | Giả định |
|---|---|
| Danh sách ca của tôi | `GET /cases` → `{items: CaseDto[]}` (mới nhất trước) |
| Chi tiết ca | `GET /cases/{id}` → `CaseDto` |
| Gửi phản ánh | `POST /cases` `{category, reference, description, attachment_name, confirmed}` (Idempotency-Key) → `CaseDto` |
| Bổ sung | `POST /cases/{id}/supplements` `{text}` (Idempotency-Key) → `CaseDto` |
| Kháng nghị | `POST /cases/{id}/appeals` `{reason, decision_version}` (Idempotency-Key) → `CaseDto` |

`CaseDto`: `{case_id, category, reference, description, attachment_name, status, version, measure, decision, appeal, history[{at,text}], created_at, updated_at}`.
- `category`: `TECHNICAL`, `PAYMENT`, `CLINICAL`, `PRIVACY`.
- `status`: `RECEIVED` → `IN_REVIEW` → `DECIDED` → `APPEALED` (→ `DECIDED` lại khi có quyết định mới).
- `measure`: `NONE`, `EXPLAIN`, `REFUND_REVIEW`, `AMEND_REVIEW`, `HOLD`.

## Quy tắc server phải kiểm
- **Gửi phản ánh:** `confirmed = true`; `description` 1–2000 ký tự sau khi cắt khoảng trắng; `reference` ≤ 64 (tùy chọn); `attachment_name` ≤ 128 (tùy chọn); nhóm hợp lệ (`VALIDATION_FAILED`, 422). Ca mới: `RECEIVED`, `version` 1, chưa có quyết định, chưa thay đổi tiền hay tài liệu.
- **Bổ sung:** không đổi `status` hay `version`; chỉ thêm vào `history`. Nội dung 1–2000 ký tự.
- **Kháng nghị:** chỉ khi `status = DECIDED` và có `decision` (`RESOURCE_STATE_CONFLICT`, 409); `decision_version` phải bằng `version` hiện tại, tức đúng quyết định người dùng đã đọc (`VERSION_CONFLICT`, 409); lý do 1–2000 ký tự. Mỗi quyết định kháng nghị một lần; quyết định mới (`version` + 1) mở lại quyền kháng nghị.
- Lệnh ghi gửi `Idempotency-Key` theo ý định (nội dung, hoặc ca + phiên bản quyết định + lý do); dùng lại khóa khi lỗi mạng/timeout, tạo khóa mới sau lỗi server đã rõ.
- Không có hàng đợi offline: cần có mạng (giống Flow 14, 15 và 16); offline thì hiện "Cần kết nối để tiếp tục", bản nhập vẫn nằm trên màn hình.

## Câu hỏi cần backend/BA chốt
1. **Tệp minh chứng:** app chỉ lưu tên tệp (đúng prototype), chưa chọn và tải tệp. Muốn tải thật cần `expo-document-picker` (hoặc image-picker) và endpoint upload.
2. **Ai được kháng nghị:** prototype cho owner và doctor kháng nghị, người chăm sóc thì không. App chưa phân biệt vai trong cùng một tài khoản; hiện mỗi tài khoản bổ sung và kháng nghị ca do chính mình gửi. Server cần quy tắc rõ (`ACCESS_DENIED`).
3. **Số lần kháng nghị và hạn kháng nghị:** prototype không giới hạn. Nếu có giới hạn (số lần, số ngày sau quyết định), cần mã lỗi riêng.
4. **Nhân viên và bác sĩ:** phân tuyến, quyết định (ops10) và phản ánh phía bác sĩ (doc09) chạy ở ứng dụng khác; app này chỉ đọc kết quả.

## Mock
- `supportMock` giữ danh sách ca; `supportMock.now` đặt được trong test.
- Công cụ thử (`api/devTools.ts`, chỉ khi `__DEV__` và mock): nhân viên phân tuyến ca và công bố quyết định với bốn biện pháp (giải thích, chuyển Finance xem xét hoàn, yêu cầu bác sĩ review hiệu chỉnh, hold khoản phải trả). Các nút "Test:" hiện ở chi tiết ca. Chúng chỉ đổi trạng thái ca, không hoàn tiền hay sửa tài liệu thật.
