// Map message lỗi backend (ví dụ "INVALID_CREDENTIAL") sang thông báo hiển thị (UX-004, AuthErrorState).
// TODO: đối chiếu đủ mã lỗi với BA-ERR-001 Error Matrix.
const AUTH_ERROR_MESSAGES: Record<string, string> = {
  INVALID_CREDENTIAL: 'Email hoặc mật khẩu không đúng',
  USER_NOT_FOUND: 'Tài khoản không tồn tại',
  USER_DISABLED: 'Tài khoản đã bị khóa',
  EMAIL_EXISTS: 'Email đã được sử dụng',
  PHONE_EXISTS: 'Số điện thoại đã được sử dụng',
  INVALID_OTP: 'Mã xác nhận không đúng',
  EXPIRED_OTP: 'Mã xác nhận đã hết hạn',
  SESSION_EXPIRED: 'Phiên đăng nhập đã hết hạn',
  NETWORK_ERROR: 'Không thể kết nối tới máy chủ',
};

export const UNKNOWN_AUTH_ERROR = 'Đã xảy ra lỗi';

export function mapAuthError(code?: string | null): string {
  return (code && AUTH_ERROR_MESSAGES[code]) || UNKNOWN_AUTH_ERROR;
}
