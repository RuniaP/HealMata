# Giả định API: Chọn bác sĩ, đặt lịch (Flow 14), đổi, hủy lịch và hoàn tiền (Flow 15)

Backend chưa có phần này; app chạy mock (`BACKEND_HAS.booking = false`) với **cổng thanh toán mô phỏng** và hồ sơ bác sĩ minh họa. Khi backend chốt: chỉnh `src/features/booking/api/bookingApi.ts` rồi đổi cờ sang `true`.

## Nguyên tắc
- Khung giờ, giữ chỗ, báo giá, tiền và việc tạo lịch **do server quyết định**; app chỉ hiển thị. Lệnh ghi có `Idempotency-Key`.
- **Đã nhận tiền chưa có nghĩa là đã có lịch.** Lịch chỉ `CONFIRMED` khi server tạo xong; có thể ở `PENDING` rồi được xác nhận, hoặc người dùng yêu cầu hoàn.
- Người đặt và người trả tiền có thể khác người được tư vấn. Người chăm sóc đặt hộ cho hồ sơ được chia sẻ (grant còn hiệu lực); phải xác nhận đúng người được tư vấn (`confirmed_patient: true`).
- Giờ tính theo Việt Nam (UTC+7), mỗi khung 30 phút: 09:00, 14:30, 16:00. Tư vấn từ xa không thay thế xử trí cấp cứu.

## Endpoint (giả định)
| Việc | Giả định |
|---|---|
| Tìm bác sĩ | `GET /doctors?query=` (tên hoặc chuyên khoa, không phân biệt hoa thường); `GET /doctors/{id}` |
| Khung giờ còn trống | `GET /doctors/{id}/slots?date=YYYY-MM-DD` → `[{slot, label, available}]` |
| Giữ chỗ | `POST /bookings/holds` `{doctor_id, patient_profile_id, patient_name, payer_name, date, slot, reason, confirmed_patient}` (Idempotency-Key) → `HoldDto` (`HELD`, `expires_at` = 5 phút, `quote`) |
| Xem giữ chỗ | `GET /bookings/holds/{id}` (`HELD`, `EXPIRED`, `CONVERTED`) |
| Thanh toán | `POST /bookings/holds/{id}/pay` (Idempotency-Key) → `{payment_ref, hold, booking}` |
| Lịch | `GET /bookings`, `GET /bookings/{id}`; `POST /bookings/{id}/check` (kiểm tra lại kết quả tạo lịch) |
| Yêu cầu hoàn (lịch chưa xác nhận) | `POST /bookings/{id}/refund-requests` (Idempotency-Key) |

## Quy tắc server phải kiểm
- **Giữ chỗ:** cần `confirmed_patient`, lý do 1–500 ký tự, khung giờ hợp lệ và chưa qua (`SLOT_IN_PAST`, 422), còn trống (`SLOT_UNAVAILABLE`, 409: có người đang giữ chỗ còn hiệu lực hoặc đã có lịch `PENDING`/`CONFIRMED`). Mỗi tài khoản chỉ giữ một chỗ tại một thời điểm (giữ chỗ mới thay chỗ cũ chưa thanh toán). Giữ chỗ hết hạn sau 5 phút thì nhả chỗ.
- **Báo giá** (`quote`): bác sĩ, người được tư vấn, người đặt, ngày giờ, phí dịch vụ (240.000 đ mẫu), tổng. Chính sách mẫu: đổi lịch trước 2 giờ không thêm phí; hủy trước 2 giờ hoàn đủ phí. Kết quả hoàn tiền cần xác minh riêng.
- **Thanh toán:** mỗi giữ chỗ chỉ thanh toán một lần (khóa khác, cùng giữ chỗ → trả lại kết quả cũ, không tạo lịch thứ hai). Thanh toán thành công khi giữ chỗ còn hiệu lực → lịch `CONFIRMED`, giữ chỗ `CONVERTED`. Trả tiền nhưng giữ chỗ đã hết hạn hoặc chưa tạo được lịch → lịch `PENDING`.
- **Hoàn:** chỉ lịch `PENDING` yêu cầu hoàn ở bước này (→ `CANCELLED` + `refund{status: REQUESTED, reference, amount_vnd}`, nhả chỗ); lịch `CONFIRMED` đi theo luồng đổi/hủy (409 `RESOURCE_STATE_CONFLICT`).
- Lỗi chung: `VALIDATION_FAILED` (422), `RESOURCE_NOT_FOUND` (404), `ACCESS_DENIED` (403, không có quyền đặt cho hồ sơ này).

## Mock và thử nghiệm
Ba bác sĩ minh họa (BS. Cindy Hoa, Laura Kim, Chris Tan). Khung 09:00 của BS. Laura Kim luôn kín để thử nhánh hết chỗ. Màn thanh toán có hai nút mô phỏng: "Thanh toán thành công" và "Đã trả, chưa tạo được lịch" (chỉ hiện khi chạy mock). Đồng hồ giữ chỗ chạy thật 5 phút.

## Cổng thanh toán thật
Chưa tích hợp. Cần cổng thanh toán và backend ghi nhận giao dịch, đối soát với `payment_ref`; thay các nút mô phỏng ở `BookingPaymentScreen`.

## Flow 15: Đổi, hủy lịch và hoàn tiền (giả định, gửi bạn backend/BA xác nhận)
Màn: s55 danh sách, s56 chi tiết, s57 điều kiện và ảnh hưởng tiền (kèm popup HM-POP-18 xác nhận hủy), s51-change chọn lịch thay thế, s52-change xem lại thay đổi, s58 theo dõi hoàn tiền.

| Việc | Giả định |
|---|---|
| Điều kiện đổi/hủy | `GET /bookings/{id}/policy` → `{booking_id, version, can_change, can_cancel, deadline_at, change_fee_vnd, refund_vnd, blocked_reason}`; `blocked_reason`: `NOT_CONFIRMED` (lịch chưa xác nhận) hoặc `WINDOW_CLOSED` (quá hạn). **Server tính**, app không tự suy ra tiền |
| Đổi lịch | `POST /bookings/{id}/reschedule` `{date, slot, reason, confirmed_patient, expected_version}` (Idempotency-Key) → `BookingDto` (cùng `booking_id`, `version`+1) |
| Hủy lịch | `POST /bookings/{id}/cancellations` `{expected_version}` (Idempotency-Key) → `BookingDto` (`CANCELLED`, `refund{REQUESTED, reference, amount_vnd}`) |
| Cập nhật hoàn tiền | `POST /bookings/{id}/refund/check` → `BookingDto` (`refund.status`: `REQUESTED` → `PROCESSING` → `VERIFIED`) |

Quy tắc server phải kiểm:
- **Chính sách mẫu:** đổi hoặc hủy tự phục vụ được **đến 2 giờ trước giờ bắt đầu**; đổi không thêm phí; hủy trước hạn dự kiến hoàn đủ phí (240.000 đ mẫu). Chỉ lịch `CONFIRMED` đổi, hủy được (`RESOURCE_STATE_CONFLICT`, 409). Lịch `PENDING` vẫn đi theo yêu cầu hoàn của Flow 14.
- **Quá hạn** (`CHANGE_WINDOW_CLOSED`, 409): app chỉ báo "không còn đổi hoặc hủy được trong ứng dụng", **không hứa số tiền hoàn nào**. **Câu hỏi cần BA chốt:** sau mốc 2 giờ, người dùng có được hủy với mức hoàn thấp hơn (hoặc không hoàn) hay phải qua hỗ trợ (Flow 17)? Hiện mock chặn cả đổi và hủy.
- **Đổi lịch:** chọn lịch mới **chưa** làm mất lịch cũ. Server kiểm lại khi nhận lệnh: khung giờ còn trống (`SLOT_UNAVAILABLE`, 409), chưa qua (`SLOT_IN_PAST`, 422), khác lịch hiện tại, `confirmed_patient`, lý do 1–500 ký tự (`VALIDATION_FAILED`, 422), `expected_version` khớp (`VERSION_CONFLICT`, 409). Lỗi bất kỳ thì lịch cũ giữ nguyên. Thành công thì nhả chỗ cũ, chiếm chỗ mới, giữ nguyên giao dịch thanh toán. Bác sĩ và người được tư vấn không đổi (đổi hai thứ này là đặt lịch mới).
- **Hủy lịch:** lịch → `CANCELLED`, nhả chỗ, tạo **một** yêu cầu hoàn. Hủy lại lịch đã hủy (khóa khác, phiên bản cũ) trả lại yêu cầu hoàn đã có, không tạo yêu cầu thứ hai (prototype: "Yêu cầu hoàn tiền đã tồn tại").
- **Hoàn tiền:** `VERIFIED` chỉ là "đã xác minh hoàn tiền"; ngân hàng có thể ghi có muộn hơn. App không viết "tiền đã về" ở bất kỳ trạng thái nào.
- App gửi `Idempotency-Key` theo ý định (lịch + phiên bản + lịch mới; hoặc lịch + phiên bản khi hủy), dùng lại khóa khi lỗi mạng/timeout, tạo khóa mới sau lỗi server đã rõ.

Mock: hạn đổi/hủy tính theo `bookingMock.now()`; `refund/check` mô phỏng tiến một bước mỗi lần bấm (server thật tự cập nhật theo bên thanh toán), có ghi chú "Bản thử" trên màn s58 khi chạy mock. Không có hàng đợi offline cho đổi, hủy (lệnh liên quan tiền cần xác nhận của server, giống Flow 14).

## Chưa làm (các luồng sau trong prototype)
Không còn mục nào trong luồng đặt lịch. Chuẩn bị, tham gia và tài liệu tư vấn: Flow 16, xem `docs/consult-api-assumptions.md`. Phản ánh và hỗ trợ ("Gửi phản ánh về lịch", "Cần hỗ trợ" ở s58): Flow 17, xem `docs/support-api-assumptions.md`.
