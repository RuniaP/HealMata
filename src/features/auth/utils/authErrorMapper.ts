import { ApiError, CLIENT_ERROR } from '../../../services/apiClient';

// Backend Handoff chỉ liệt kê mã lỗi chung (AUTH_REQUIRED, ACCESS_DENIED, VALIDATION_FAILED, RATE_LIMITED...),
// chưa có mã riêng cho từng lỗi Auth, nên ngoài mã máy đọc còn map theo HTTP status và ngữ cảnh.
// TODO: đối chiếu với workbook bản địa hóa và BA-ERR-001 khi backend chốt mã lỗi.
export type AuthErrorContext = 'login' | 'register' | 'verifyEmail' | 'recovery' | 'link' | 'general';

export const UNKNOWN_AUTH_ERROR = 'Đã xảy ra lỗi';

export const AUTH_MESSAGES = {
  invalidCredential: 'Email hoặc mật khẩu không đúng',
  accountDisabled: 'Tài khoản đã bị khóa',
  emailExists: 'Email đã được sử dụng',
  invalidCode: 'Mã xác nhận không đúng',
  expiredCode: 'Mã xác nhận đã hết hạn',
  tooManyAttempts: 'Bạn thử quá nhiều lần, vui lòng thử lại sau',
  sessionExpired: 'Phiên đăng nhập đã hết hạn',
  network: 'Không thể kết nối tới máy chủ',
  timeout: 'Máy chủ phản hồi quá lâu, vui lòng thử lại',
  validation: 'Thông tin chưa hợp lệ',
  notAllowed: 'Bạn không có quyền thực hiện thao tác này',
} as const;


export function mapAuthError(error: ApiError, context: AuthErrorContext = 'general'): string {
  if (error.code === CLIENT_ERROR.network) return AUTH_MESSAGES.network;
  if (error.code === CLIENT_ERROR.timeout) return AUTH_MESSAGES.timeout;
  if (error.code === 'RATE_LIMITED' || error.httpStatus === 429) return AUTH_MESSAGES.tooManyAttempts;

  const code = error.code.toUpperCase();
  if (code.includes('EXPIRED')) return context === 'general' || context === 'login' ? AUTH_MESSAGES.sessionExpired : AUTH_MESSAGES.expiredCode;

  switch (context) {
    case 'login':
    case 'link':
      if (error.httpStatus === 401) return AUTH_MESSAGES.invalidCredential;
      if (error.httpStatus === 403) return AUTH_MESSAGES.accountDisabled;
      break;
    case 'register':
      if (error.httpStatus === 409) return AUTH_MESSAGES.emailExists;
      break;
    case 'verifyEmail':
    case 'recovery':
      if (error.httpStatus === 422 || error.httpStatus === 400 || error.httpStatus === 401) return AUTH_MESSAGES.invalidCode;
      break;
    default:
      break;
  }

  if (error.code === 'AUTH_REQUIRED') return AUTH_MESSAGES.sessionExpired;
  if (error.code === 'ACCESS_DENIED') return AUTH_MESSAGES.notAllowed;
  if (error.code === 'VALIDATION_FAILED' || error.httpStatus === 422) return AUTH_MESSAGES.validation;
  return UNKNOWN_AUTH_ERROR;
}

/** Chuyển bất kỳ lỗi nào thành message hiển thị. Không lộ lỗi nội bộ ra UI. */
export function toAuthErrorMessage(error: unknown, context: AuthErrorContext = 'general'): string {
  return error instanceof ApiError ? mapAuthError(error, context) : UNKNOWN_AUTH_ERROR;
}
