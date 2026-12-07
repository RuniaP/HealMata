# Giả định API Gia đình (Flow 05–07) — chưa có hợp đồng

Backend Handoff v1.1 xếp Flow 05 (mời và kết nối), 06 (xem và nhập hộ trong quyền), 07 (thu hồi quyền, rời kết nối) vào Đợt 2 và CHƯA có API.
Mô hình khái niệm theo handoff: Invitation, Connection, AccessGrant, AccessGrantRevision, Revocation, AuditEvent.
Nguyên tắc cần kiểm: lời mời chưa active thì chưa mở dữ liệu; quyền A → B được lưu và kiểm độc lập với B → A; lệnh mới bị từ chối sau thu hồi.
Toàn bộ giả định nằm trong `src/features/family/api/familyApi.ts` và `types/familyTypes.ts`.

## Đường dẫn giả định
| Màn | API |
|---|---|
| s06 Tổng quan | GET /profiles/{profileId}/access-grants, GET /access-grants/received, GET /profiles/{profileId}/invitations, GET /invitations/received |
| s07 Tạo lời mời | POST /profiles/{profileId}/invitations {recipient_name, recipient_email, scopes} (Idempotency-Key) |
| s07-share Hủy lời mời | DELETE /invitations/{id} |
| s08 Người nhận phản hồi | POST /invitations/{id}/accept, POST /invitations/{id}/decline |
| s09 Chủ hồ sơ xác nhận đúng người | POST /invitations/{id}/confirm (kích hoạt grant), POST /invitations/{id}/reject |
| s17 Chi tiết quyền | GET /access-grants/{id} |
| s17-reduce Giảm quyền | PATCH /access-grants/{id} {expected_version, scopes} (chỉ được bỏ quyền) |
| s17 Ngừng chia sẻ / rời quyền | POST /access-grants/{id}/revoke, POST /access-grants/{id}/leave {expected_version} |

## Cần xác nhận
1. Cơ chế xác nhận "đúng người nhận" (prototype: người nhận chấp nhận, chủ hồ sơ đối chiếu rồi kích hoạt) và cách gửi mã lời mời (email, mã chia sẻ).
2. Phạm vi (scope): schedule, medicine, health, write, edit. Quyền xem và quyền ghi là hai phạm vi riêng.
3. Hồ sơ nào được chia sẻ: app đang chia sẻ HỒ SƠ ĐANG XEM; lời mời nhận được thuộc về tài khoản.
4. Khi nhận grant: hồ sơ của người chia sẻ có xuất hiện trong danh sách hồ sơ (Chọn hồ sơ) và Hôm nay của người thân (s16) hay không. Chưa nối.
5. Thu hồi: xử lý cache và hàng đợi offline phía client khi mất quyền (handoff: theo chính sách), cùng thông báo tới module Nhắc.
6. Bản thử nghiệm có hai nút giả lập bên kia ("Test: giả lập người nhận chấp nhận", "Test: giả lập chủ hồ sơ xác nhận"), chỉ hiện khi chạy dev với API giả lập.
7. Quy tắc lời mời (Flow 05) app đang giả định backend phải kiểm: không mời chính tài khoản của mình (422 `SELF_INVITATION`; app cũng chặn ở form); mỗi hồ sơ chỉ có một lời mời đang mở (PENDING hoặc ACCEPTED) cho cùng một email (409 `INVITATION_ALREADY_EXISTS`); chỉ đúng tài khoản người nhận mới xem và phản hồi được lời mời (403 `ACCESS_DENIED`, app báo "thuộc tài khoản khác"); chấp nhận không tự mở dữ liệu, chỉ chủ hồ sơ xác nhận mới kích hoạt grant.
8. Mã lời mời: app chia sẻ qua khay chia sẻ của hệ điều hành (có "Sao chép" trên máy). Chưa dùng clipboard riêng để khỏi thêm thư viện.
9. Flow 06 (xem và nhập hộ trong quyền): hồ sơ được chia sẻ lấy từ grant chiều đến còn ACTIVE (`GET` danh sách grant chiều đến của tài khoản). App cần từ grant: `profile_id`, `profile_name`, `counterpart_name` (chủ hồ sơ), `scopes`, `grant_id` và nên có thêm múi giờ của hồ sơ (app đang tạm dùng Asia/Ho_Chi_Minh).
10. Quy tắc quyền (app chặn ở giao diện, backend BẮT BUỘC kiểm lại ở server, trả 403 `ACCESS_DENIED`): xem lịch thuốc cần `schedule`; xem lần dùng và lịch sử thuốc cần `medicine`; xem sức khỏe cần `health`. Ghi là phạm vi riêng: quản lý lịch cần `write` + `schedule`; ghi nhận thuốc hộ cần `write` + `medicine`; nhập số đo hộ cần `write` + `health`; hiệu chỉnh cần thêm `edit`. Người ghi (`actor`) luôn là tài khoản người thao tác lấy từ token, không phải chủ hồ sơ.
11. Mất quyền: khi grant bị giảm hoặc thu hồi, các API dữ liệu của hồ sơ đó trả 403; app hiện "Quyền truy cập đã thay đổi" kèm "Xem quyền hiện tại" và "Chọn hồ sơ khác". Quyền được tải lại mỗi lần mở Chọn hồ sơ và Hôm nay của người thân.
12. Flow 07 (thu hồi quyền và rời kết nối): giảm quyền `PATCH /access-grants/{id}` với `expected_version` và `scopes` mới (chỉ được bỏ quyền; thêm quyền trả 403 và cần lời mời mới); server gỡ luôn `write` và `edit` khi không còn `medicine` và `health`. Ngừng chia sẻ (chủ hồ sơ) `POST /access-grants/{id}/revoke`; rời quyền (người nhận) `POST /access-grants/{id}/leave`; đều có `expected_version` và `Idempotency-Key`. Lỗi: `VERSION_CONFLICT` (409), `RESOURCE_STATE_CONFLICT` (409: grant đã REVOKED), `ACCESS_DENIED` (403: sai chiều hoặc sai tài khoản). Thu hồi chỉ dừng quyền truy cập: dữ liệu gốc và tác giả của các ghi nhận đã lưu được giữ nguyên.

