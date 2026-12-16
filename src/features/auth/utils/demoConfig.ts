// Dùng API giả lập khi chưa có backend. Tắt bằng biến môi trường EXPO_PUBLIC_USE_MOCK_AUTH=false (xem .env.example).
export const AUTH_USE_MOCK: boolean = process.env.EXPO_PUBLIC_USE_MOCK_AUTH !== 'false';

// Backend thật hiện có những phần nào. Phần chưa có vẫn chạy bằng mock kể cả khi EXPO_PUBLIC_USE_MOCK_AUTH=false.
// Khi backend bổ sung endpoint, đổi cờ tương ứng sang true (và chỉnh `*Api.ts` theo hợp đồng).
// Dùng TOÀN BỘ chức năng qua back-end tự dựng (thư mục healmata-backend): đặt EXPO_PUBLIC_BACKEND_FULL=true cùng EXPO_PUBLIC_USE_MOCK_AUTH=false
// và EXPO_PUBLIC_API_BASE_URL trỏ về máy chạy back-end. Xem docs/backend-local.md. Không đặt thì giữ nguyên hành vi cũ (chỉ Flow 01–02 là thật).
// Group mode is explicit. Demo takes priority; legacy Node mode stays available.
export const GROUP_BACKEND = !AUTH_USE_MOCK && process.env.EXPO_PUBLIC_BACKEND_GROUP === 'true';
const BACKEND_FULL: boolean = !GROUP_BACKEND && process.env.EXPO_PUBLIC_BACKEND_FULL === 'true';

const PARTIAL_BACKEND = {
  auth: true, // Flow 01: sign-in email/social, link, session/restore, recovery (chưa có: đăng ký, xác minh email, đổi mật khẩu bằng mã)
  schedules: true, // Flow 02: CRUD lịch thuốc (chưa có: today, lần dùng, ghi nhận Đã uống, lịch sử)
  today: false,
  doses: false,
  health: false,
  family: false,
  booking: false, // chọn bác sĩ và đặt lịch (Flow 14): chưa có hợp đồng, xem docs/booking-api-assumptions.md
  plus: false, // Family Plus (Flow 13): chưa có hợp đồng, xem docs/plus-api-assumptions.md
  care: false, // việc chăm sóc và bàn giao (Flow 11): chưa có hợp đồng, xem docs/care-api-assumptions.md
  consult: false, // chuẩn bị, tham gia và tài liệu tư vấn (Flow 16): chưa có hợp đồng, xem docs/consult-api-assumptions.md
  support: false, // phản ánh, hỗ trợ và kháng nghị (Flow 17): chưa có hợp đồng, xem docs/support-api-assumptions.md
  account: false, // xóa tài khoản (Flow 10): chưa có hợp đồng, xem docs/account-api-assumptions.md
} as const;

export type BackendFeature = keyof typeof PARTIAL_BACKEND;

export const BACKEND_HAS: Record<BackendFeature, boolean> = BACKEND_FULL
  ? (Object.fromEntries((Object.keys(PARTIAL_BACKEND) as BackendFeature[]).map((k) => [k, true])) as Record<BackendFeature, boolean>)
  : PARTIAL_BACKEND;

/** true nếu phần này phải dùng API giả lập (đang bật mock chung, hoặc backend chưa có phần đó). */
export const shouldMock = (feature: BackendFeature): boolean => AUTH_USE_MOCK || !BACKEND_HAS[feature];

/**
 * Backend có endpoint /profiles hay chưa. Tài liệu backend hiện CHƯA có /profiles (chỉ có profileId seed).
 * Tạm thời app vẫn gọi GET /profiles; nếu server trả 404 thì dùng hồ sơ chính suy ra từ tài khoản (profile_id = user.id).
 * Khi backend có /profiles và cờ first_setup_completed, đổi HONOR_FIRST_SETUP_FLAG sang true.
 */
export const HONOR_FIRST_SETUP_FLAG = false;

// Tài khoản demo để xem các trang sau đăng nhập khi chưa có backend (chỉ hoạt động với authApiMock).
export const DEMO_ACCOUNT = {
  email: 'demo@healmata.com',
  password: 'Demo@1234',
  fullName: 'Ngọc Mai',
} as const;

// Mã OTP mẫu của prototype/mock.
export const DEMO_VERIFICATION_CODE = '123456';
