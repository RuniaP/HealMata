# Tích hợp backend thật (API_HANDOFF_FRONTEND, 19/11/2026)

Base URL: `https://healthmata-api.onrender.com/api/v1`. Backend do bạn trong nhóm làm. Chỉ có Flow 01 (Auth) và Flow 02 (lịch thuốc).
Bật bằng `EXPO_PUBLIC_USE_MOCK_AUTH=false`. Phần backend chưa có vẫn chạy mock (cờ `BACKEND_HAS` trong `src/features/auth/utils/demoConfig.ts`).

## Đã nối
| App | Backend |
|---|---|
| Đăng nhập | `POST /auth/sign-in/email` `{email,password,platform}` |
| Google/Facebook (API) | `POST /auth/sign-in/social` `{provider,identity_token,platform}`; 409 `ACCOUNT_LINK_REQUIRED` |
| Liên kết (s26) | đăng nhập tài khoản cũ rồi `POST /auth/providers/link` (Bearer) |
| Giữ phiên | `POST /auth/session/restore` `{refresh_token}` (xoay vòng) |
| Khôi phục (gửi yêu cầu) | `POST /auth/recovery` |
| Đăng xuất | `DELETE /auth/session` `{refresh_token, all_devices}` (Bearer là access token hiện tại) |
| Đánh thức server | `GET /auth/health` |
| Lịch thuốc | `GET/POST /profiles/{id}/medication-schedules`, `GET/PATCH .../{scheduleId}`, `POST .../{scheduleId}/stop` |

## Quy ước phía app
- Response thành công bọc `{success,data,message}`: `apiClient` bóc `data`. Lỗi `{success:false,error:{code,message}}`: thông báo hiển thị là tiếng Việt do app map theo `code`.
- Access token sống 900 giây. Gặp 401: `apiClient` làm mới bằng refresh token (một lần, dùng chung giữa các request) rồi gửi lại ĐÚNG request đó với cùng `Idempotency-Key`. Refresh token cũ gửi lại sẽ bị backend thu hồi mọi phiên (`SESSION_REVOKED`), nên token mới được lưu ngay khi nhận.
- `SESSION_EXPIRED`/`SESSION_REVOKED`: xóa SecureStore, hiện popup hết phiên.
- Backend ngủ sau 15 phút: request đầu dùng timeout 60 giây; app gọi `GET /auth/health` khi mở.
- Lịch thuốc: `ONCE`↔`ONE_TIME`, `WEEKLY`↔`WEEKDAYS`, thứ trong tuần 0=CN..6=T7 (app) ↔ 1=T2..7=CN (backend). Response ghi chỉ là tóm tắt thao tác nên màn hình tải lại bằng GET. Danh sách gom hết các trang (limit 100).
- Backend chưa có `GET /session`: dùng phiên vừa đăng nhập, hoặc `session/restore` khi mở lại app.

## Tạm thời (sửa sau)
1. **`/profiles`** (chưa có ở backend): app gọi `GET /profiles` (giả định trả `{items:[{profile_id,display_name,timezone}]}`). Nếu 404 thì chỉ dùng **hồ sơ seed đã được tài liệu liệt kê cho `test@example.com`** (`...a11` "Test Patient Mai" và `...a99` "Profile B", xem `SEED_PROFILES` trong `authApi.ts`). **Tài khoản khác không có hồ sơ nào**: trong CSDL mã hồ sơ khác mã tài khoản nên không suy ra được; app đưa vào màn thiết lập và tạo hồ sơ báo "chưa được máy chủ hỗ trợ" cho đến khi backend có `/profiles`. Khi có: đặt `HONOR_FIRST_SETUP_FLAG = true`.
2. **Đăng xuất**: đã nối `DELETE /auth/session` (cập nhật 26/11/2026). Gọi lỗi, mất mạng hoặc phiên đã hết hạn thì vẫn xóa phiên local; chỉ chờ tối đa 8 giây. Hàm `authApi.logout({ allDevices: true })` đã sẵn cho "đăng xuất mọi thiết bị" nhưng chưa có nút trên giao diện (prototype không có).
3. **Chưa có ở backend** (app báo "Tính năng này chưa được máy chủ hỗ trợ"): đăng ký, xác minh email, xác nhận khôi phục (mã + mật khẩu mới).
4. **Mock khi backend thật**: Hôm nay, lần dùng thuốc, "Đã uống", Hiệu chỉnh, lịch sử dùng thuốc (giả định API: `docs/medication-api-assumptions.md`), Sức khỏe, Gia đình. Lịch thuốc thật không xuất hiện trong "Hôm nay" mock.
5. Tên hiển thị tài khoản: backend chưa trả, app lấy từ hồ sơ.

## Câu hỏi cho bạn backend
- `/profiles` (danh sách, tạo hồ sơ) và `first_setup_completed` được hoàn tất bằng API nào?
- Endpoint đăng xuất, đăng ký, xác minh email, xác nhận khôi phục?
- `today`, lần dùng thuốc, ghi nhận "Đã uống", hiệu chỉnh (`AMEND_TAKEN`, `RETRACT_CONFIRMATION`), lịch sử dùng thuốc: khi nào có, đường dẫn là gì?
- (Đã chốt theo backend) Lịch `STOPPED` không sửa hoặc dừng tiếp được: nút "Sửa lịch" bị tắt, mock trả `RESOURCE_STATE_CONFLICT`. Nếu muốn "bật lại lịch" như prototype cần backend bổ sung thao tác kích hoạt lại.
- `WEEKDAYS` với `days_of_week` rỗng có hợp lệ không? `ONE_TIME` có cần `end_date` không?

## Đối chiếu với lược đồ CSDL (SQL migration 000001–000008, 26/11/2026)
Đã nối thêm: `device_id` (mã ngẫu nhiên tạo một lần mỗi lần cài app, lưu trong kho bảo mật) được gửi khi đăng nhập email, đăng nhập mạng xã hội và làm mới phiên, vì bảng `user_sessions` có `device_id`, `platform`, `last_active_at`.

| Bảng | Điều rút ra | Ảnh hưởng đến app |
|---|---|---|
| `users` (`full_name`, `email`, `phone`, `status` active/disabled/deleted, `first_setup_completed`) | Có tên và số điện thoại nhưng phản hồi đăng nhập không trả `full_name`; chưa có đăng nhập bằng số điện thoại. `deleted` khớp luồng xóa tài khoản (Flow 10). | App lấy tên hiển thị từ hồ sơ. Đề nghị backend trả `full_name` trong `user`, và trả lỗi riêng khi tài khoản `deleted`. |
| `otp_requests` (`purpose`, `attempts`, `expires_at`, `verified_at`) | Backend định dùng mã OTP: có thể cho đăng ký, xác minh email, xác nhận khôi phục. | Các màn đăng ký, xác minh email, đặt lại mật khẩu của app đã có ô nhập mã; đang báo "chưa được máy chủ hỗ trợ". Cần endpoint tương ứng. |
| `social_accounts` (`provider`, `provider_user_id`, `provider_email`) | Khớp luồng liên kết Google/Facebook. | Không đổi. |
| `refresh_tokens`, `user_sessions` | Phiên gắn với thiết bị, hỗ trợ đăng xuất từng phiên hoặc mọi thiết bị. | Đã nối đăng xuất và `device_id`. Chưa có API liệt kê thiết bị đang đăng nhập. |
| `profiles` (`owner_account_id`, `display_name`, `timezone`) | **Mã hồ sơ KHÁC mã tài khoản**; dữ liệu seed có hai mã trùng nhau chỉ là ngẫu nhiên. Chưa có endpoint danh sách hoặc tạo hồ sơ. | Cách tạm "hồ sơ chính = user.id" chỉ đúng với dữ liệu seed; **tài khoản mới sẽ sai mã hồ sơ** (lỗi 403 hoặc 404 khi gọi lịch thuốc). Backend cần `GET /profiles`, `POST /profiles` trước khi dùng tài khoản thật. |
| `medication_schedules`, `schedule_revisions` | Khớp Flow 02: phiên bản, `effective_at`, `recurrence_rule` JSON, `timezone`. | Không đổi. |
| `dose_occurrences` (`status` PENDING/TAKEN/SKIPPED, `version`; id chuỗi tối đa 64 ký tự) | Mô hình lần dùng là **chuyển trạng thái**, **không có bảng sự kiện** (không có giờ tự báo, người ghi, lý do hiệu chỉnh) và có thêm trạng thái SKIPPED. | Flow 03 của app giả định sự kiện `CONFIRM_TAKEN`, `AMEND_TAKEN`, `RETRACT_CONFIRMATION`. Khi backend mở API lần dùng cần chốt lại: ánh xạ `NOT_REPORTED`↔`PENDING`, `CONFIRMED`↔`TAKEN`; bỏ qua (`SKIPPED`) có cần màn hình không; hiệu chỉnh và lịch sử cần thêm bảng sự kiện. |
| `operations` (khóa chính `actor_account_id` + `id` tối đa 64 ký tự, `payload_hash`, `status`) | Idempotency-Key tính **theo từng tài khoản**, tối đa 64 ký tự; cùng khóa mà nội dung khác thì bị `OPERATION_KEY_REUSED`. | Khóa của app là UUID v4 (36 ký tự) và đã được tạo mới khi nội dung đổi (hiệu chỉnh, bàn giao, hoàn tiền...). Không đổi. |

## Rà soát khớp backend (26/11/2026, theo `API_HANDOFF_FRONTEND.md` và lược đồ PostgreSQL)
Đã sửa trong app:
- **Đăng nhập mạng xã hội** chỉ gửi `provider`, `identity_token`, `platform` (đúng tài liệu); `device_id` chỉ gửi khi đăng nhập email và làm mới phiên.
- **Email** gửi lên luôn cắt khoảng trắng và viết thường (cột `email` của PostgreSQL phân biệt hoa thường), áp dụng cho đăng nhập, khôi phục và liên kết.
- **Hồ sơ**: bỏ cách suy ra mã hồ sơ từ mã tài khoản (sai với tài khoản mới); chỉ dùng hồ sơ seed của tài khoản mẫu (mục "Tạm thời" ở trên).
- **Lịch thuốc đã dừng**: không sửa được ("Sửa lịch" bị tắt kèm ghi chú); mock cũng trả 409 như backend.
- **Thông báo lỗi lịch thuốc** theo bảng mã lỗi của backend: `VERSION_CONFLICT` ("Lịch thuốc đã được cập nhật ở nơi khác. Vui lòng tải lại dữ liệu mới nhất."), `RESOURCE_STATE_CONFLICT` ("Lịch thuốc này đã dừng, không thể thao tác tiếp."), `ACCESS_DENIED`, `RESOURCE_NOT_FOUND`, `INTERNAL_ERROR`, và `VALIDATION_FAILED` hiển thị `error.message` do server trả.
- **Xung đột phiên bản khi sửa lịch**: màn xem lại hiện thông báo và nút "Tải lại dữ liệu mới nhất" (về chi tiết, tự tải lại); khi dừng lịch bị 409 thì tự tải lại chi tiết. `OPERATION_KEY_REUSED` thì tạo Idempotency-Key mới cho lần bấm sau.
- **Idempotency-Key** luôn là UUID v4 (kể cả mã lượt hỏi đáp sức khỏe), tối đa 64 ký tự như cột `operations.id`.

Đã khớp sẵn (không đổi): đường dẫn và tiền tố `/api/v1`, bọc `{success,data,message}`, mã lỗi Auth, `Authorization: Bearer`, `X-Correlation-ID`, refresh token xoay vòng, đăng xuất `DELETE /auth/session`, phân trang `page`/`limit` (tối đa 100), `recurrence` (`DAILY`/`WEEKDAYS`/`ONE_TIME`, `days_of_week` 1–7), `expected_version`, hủy lời nhắc cục bộ khi dừng lịch, timeout lần gọi đầu 60 giây (Render ngủ).

Giới hạn độ dài theo cột PostgreSQL (`medication_name`, `display_name`: `VARCHAR(255)`; `timezone`: 50; mã lần dùng và Idempotency-Key: 64): các giới hạn nhập liệu của app đều chặt hơn, nên không bị vượt.

