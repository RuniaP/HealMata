> **Đã lỗi thời một phần (19/11/2026):** Flow 01 và lịch thuốc đã nối backend thật, xem `docs/backend-integration.md`. File này giữ các giả định cho phần backend CHƯA có (đăng ký, xác minh email, khôi phục bằng mã, /profiles, đăng xuất, Hôm nay).

# Giả định API Auth (theo Backend Handoff v1.1, 11/11/2026)

Backend Handoff mô tả đường dẫn của Flow 01 nhưng CHƯA khóa request/response. Toàn bộ giả định dưới đây nằm trong
`src/features/auth/api/authApi.ts`, `types/auth*Types.ts` và `utils/sessionMapper.ts`. Khi backend chốt chỉ cần sửa các file đó.

## Đường dẫn (có trong handoff, tiền tố /v1 nằm trong API_BASE_URL)
| Màn | API |
|---|---|
| sta01 Khởi động | GET /session |
| s02 Đăng nhập email | POST /auth/login |
| s02/s26 Google, Facebook, liên kết | POST /auth/provider/exchange, POST /auth/identities/link |
| s23/s24 Đăng ký, xác minh email | POST /auth/registrations, POST /auth/email-verifications, POST /auth/email-verifications/confirm |
| s25 Khôi phục | POST /auth/recoveries, POST /auth/recoveries/confirm |
| s03 Thiết lập hồ sơ | GET /profiles, POST /profiles |
| s04 Hôm nay | GET /profiles/{profileId}/today?date= |
| s19 Đăng xuất | DELETE /session |

## Cần xác nhận với backend
1. **Cơ chế phiên**: đang giả định Bearer token trong `session.token`, lưu SecureStore, gửi `Authorization: Bearer`.
   Nếu dùng cookie: bỏ token storage, thêm `credentials: 'include'` ở apiClient. Chưa có refresh token.
2. **Tên trường** (snake_case): login `{email, password}`; registrations `{email, password, display_name, accepted_terms}`;
   confirm `{email, code}`; recoveries/confirm `{email, code, new_password}`; profiles `{display_name, timezone}`.
3. **Response phiên**: `{account:{account_id,email,display_name,status,email_verified}, session:{token,expires_at}|null, next_step:'VERIFY_EMAIL'|'SETUP_PROFILE'|null}`.
4. **Mã lỗi Auth**: handoff chỉ có mã chung (AUTH_REQUIRED, ACCESS_DENIED, VALIDATION_FAILED, RATE_LIMITED...). Thông báo đang map theo HTTP status
   (login 401 = sai thông tin, 403 = khóa, register 409 = trùng email, mã xác nhận 400/422 = mã sai).
5. **Envelope lỗi**: chấp nhận `{code, request_id, fields}` phẳng hoặc `{error:{...}}`.
6. **Today**: `{profile_id,date,timezone,occurrences:[{occurrence_id,schedule_id,medication_name,instructions,scheduled_at,report_status,version}],health_record_count,reminders_enabled}`.
7. **Mật khẩu tối thiểu**: đang dùng 8 ký tự (Validation Matrix), prototype demo dùng 6.
8. **Google/Facebook**: chưa có SDK, `provider_token` đang là giá trị tạm.
9. **Múi giờ ngày "hôm nay"**: đang tính theo giờ máy.
