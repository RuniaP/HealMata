// Dùng API giả lập khi chưa có backend. Tắt bằng biến môi trường EXPO_PUBLIC_USE_MOCK_AUTH=false (xem .env.example).
export const AUTH_USE_MOCK: boolean = process.env.EXPO_PUBLIC_USE_MOCK_AUTH !== 'false';

// Tài khoản demo để xem các trang sau đăng nhập khi chưa có backend (chỉ hoạt động với authApiMock).
export const DEMO_ACCOUNT = {
  email: 'demo@healmata.com',
  password: 'Demo@1234',
  fullName: 'Ngọc Mai',
} as const;

// Mã OTP mẫu của prototype/mock.
export const DEMO_VERIFICATION_CODE = '123456';
