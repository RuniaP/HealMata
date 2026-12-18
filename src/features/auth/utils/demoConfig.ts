// Dùng API giả lập khi chưa có backend.
export const AUTH_USE_MOCK: boolean = process.env.EXPO_PUBLIC_USE_MOCK_AUTH !== 'false';

// Backend thật hiện có những phần nào.
export const GROUP_BACKEND = !AUTH_USE_MOCK && process.env.EXPO_PUBLIC_BACKEND_GROUP === 'true';
const BACKEND_FULL: boolean = !GROUP_BACKEND && process.env.EXPO_PUBLIC_BACKEND_FULL === 'true';

const PARTIAL_BACKEND = {
  auth: true, // Flow 01: sign-in email/social, link, session/restore, recovery (chưa có: đăng ký, xác minh email, đổi mật khẩu bằng mã)
  schedules: true, // Flow 02: CRUD lịch thuốc (chưa có: today, lần dùng, ghi nhận Đã uống, lịch sử)
  today: false,
  doses: false,
  health: false,
  family: false,
  booking: false,
  plus: false,
  care: false,
  consult: false,
  support: false,
  account: false,
} as const;

export type BackendFeature = keyof typeof PARTIAL_BACKEND;

export const BACKEND_HAS: Record<BackendFeature, boolean> = BACKEND_FULL
  ? (Object.fromEntries((Object.keys(PARTIAL_BACKEND) as BackendFeature[]).map((k) => [k, true])) as Record<BackendFeature, boolean>)
  : GROUP_BACKEND
    ? { ...PARTIAL_BACKEND, today: true, doses: true } // back-end nhóm đã có Flow 03; số đo (Flow 04) nối riêng trong healthService
    : PARTIAL_BACKEND;

export const shouldMock = (feature: BackendFeature): boolean => AUTH_USE_MOCK || !BACKEND_HAS[feature];

/** Backend có endpoint /profiles hay chưa. */
export const HONOR_FIRST_SETUP_FLAG = false;

// Tài khoản demo để xem các trang sau đăng nhập khi chưa có backend (chỉ hoạt động với authApiMock).
export const DEMO_ACCOUNT = {
  email: 'demo@healmata.com',
  password: 'Demo@1234',
  fullName: 'Ngọc Mai',
} as const;

// Mã OTP mẫu của prototype/mock.
export const DEMO_VERIFICATION_CODE = '123456';
