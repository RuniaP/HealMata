// Theo BA-VAL-001 Validation Matrix. Trả về message lỗi hoặc null nếu hợp lệ.
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normalizeEmail = (v: string) => v.trim().toLowerCase();

export function validateName(value: string): string | null {
  const v = value.trim();
  if (!v) return 'Vui lòng nhập họ và tên';
  if (v.length < 2) return 'Họ và tên quá ngắn';
  if (v.length > 100) return 'Họ và tên quá dài';
  return null;
}

export function validateEmail(value: string): string | null {
  const v = normalizeEmail(value);
  if (!v) return 'Vui lòng nhập email';
  if (v.length > 255) return 'Email quá dài';
  if (!EMAIL_REGEX.test(v)) return 'Email không hợp lệ';
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value) return 'Vui lòng nhập mật khẩu';
  if (!value.trim()) return 'Mật khẩu không hợp lệ';
  if (value.length < 8) return 'Mật khẩu phải có ít nhất 8 ký tự';
  if (value.length > 128) return 'Mật khẩu quá dài';
  return null;
}

export function validateConfirmPassword(password: string, confirm: string): string | null {
  if (!confirm) return 'Vui lòng xác nhận mật khẩu';
  if (confirm !== password) return 'Mật khẩu xác nhận không khớp';
  return null;
}

export function validateCode(value: string, length = 6): string | null {
  const v = value.trim();
  if (!v) return 'Vui lòng nhập mã xác nhận';
  if (!/^\d+$/.test(v)) return 'Mã xác nhận không hợp lệ';
  if (v.length !== length) return `Mã xác nhận phải gồm ${length} số`;
  return null;
}

export const TERMS_ERROR = 'Hãy đọc và chọn xác nhận điều khoản';
