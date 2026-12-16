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
  linkRequired: 'Email này đã có tài khoản HealMata. Hãy đăng nhập tài khoản đó để liên kết',
  providerLinked: 'Tài khoản mạng xã hội này đã được liên kết với người dùng khác',
  emailConflict: 'Email của tài khoản mạng xã hội không khớp với tài khoản đang đăng nhập',
  invalidProviderToken: 'Phiên đăng nhập mạng xã hội không hợp lệ hoặc đã hết hạn',
  emailMissing: 'Cần cấp quyền email để đăng nhập bằng mạng xã hội',
  notSupported: 'Tính năng này chưa được máy chủ hỗ trợ',
} as const;


export function mapAuthError(error: ApiError, context: AuthErrorContext = 'general'): string {
  if (error.code === CLIENT_ERROR.network) return AUTH_MESSAGES.network;
  if (error.code === CLIENT_ERROR.timeout) return AUTH_MESSAGES.timeout;
  if (error.code === 'RATE_LIMITED' || error.httpStatus === 429) return AUTH_MESSAGES.tooManyAttempts;

  const code = error.code.toUpperCase();
  // Mã lỗi riêng của backend Auth (API_HANDOFF_FRONTEND, mục 6).
  switch (code) {
    case 'EMAIL_ALREADY_EXISTS':
      return AUTH_MESSAGES.emailExists;
    case 'OTP_INVALID':
      return AUTH_MESSAGES.invalidCode;
    case 'OTP_EXPIRED':
      return AUTH_MESSAGES.expiredCode + '. Vui lòng gửi lại mã.';
    case 'OTP_ATTEMPTS_EXCEEDED':
      return 'Bạn đã nhập sai 5 lần. Vui lòng gửi lại mã.';
    case 'REGISTRATION_EXPIRED':
      return 'Phiên đăng ký đã hết hạn. Vui lòng quay lại màn hình tạo tài khoản.';
    case 'PASSWORD_TOO_LONG':
      return 'Mật khẩu quá dài (tối đa 72 byte UTF-8).';
    case 'EMAIL_SERVICE_UNAVAILABLE':
    case 'EMAIL_DELIVERY_FAILED':
      return 'Chưa thể gửi email xác minh. Vui lòng thử lại sau.';
    case 'REGISTRATION_CONFLICT':
      return AUTH_MESSAGES.emailExists;
    case 'EMAIL_VERIFICATION_REQUIRED':
      return 'Vui lòng xác minh email trước khi đăng nhập.';
    case 'OTP_INVALID_OR_EXPIRED':
      return 'Mã xác nhận sai, đã hết hạn hoặc vượt quá số lần thử. Vui lòng kiểm tra hoặc gửi lại mã.';
    case 'WEAK_PASSWORD':
      return 'Mật khẩu cần 8–72 byte, có chữ hoa, chữ thường, số và ký tự đặc biệt.';
    case 'ACCOUNT_LINK_REQUIRED':
      return AUTH_MESSAGES.linkRequired;
    case 'PROVIDER_ALREADY_LINKED':
      return AUTH_MESSAGES.providerLinked;
    case 'EMAIL_CONFLICT':
      return AUTH_MESSAGES.emailConflict;
    case 'INVALID_PROVIDER_TOKEN':
      return AUTH_MESSAGES.invalidProviderToken;
    case 'EMAIL_MISSING':
      return AUTH_MESSAGES.emailMissing;
    case 'INVALID_CREDENTIALS':
      return AUTH_MESSAGES.invalidCredential;
    case 'ACCOUNT_DISABLED':
      return AUTH_MESSAGES.accountDisabled;
    case 'SESSION_REVOKED':
    case 'AUTH_UNAUTHORIZED':
      return AUTH_MESSAGES.sessionExpired;
    case 'AUTH_VALIDATION_ERROR':
    case 'AUTH_BAD_REQUEST':
      return AUTH_MESSAGES.validation;
    case 'FEATURE_NOT_AVAILABLE':
      return AUTH_MESSAGES.notSupported;
  }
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
