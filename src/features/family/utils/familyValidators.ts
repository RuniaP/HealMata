import type { AccessScopes } from '../types';
import { hasAnyDataScope } from './familyMeta';

export const validateRecipientName = (v: string) => {
  const t = v.trim();
  if (!t) return 'Vui lòng nhập tên người nhận';
  return t.length > 100 ? 'Tên quá dài' : null;
};

export const validateShareScopes = (s: AccessScopes) => (hasAnyDataScope(s) ? null : 'Hãy chọn ít nhất một dữ liệu để chia sẻ.');

/** Giảm quyền: phải bỏ ít nhất một quyền, và không bỏ hết (muốn dừng hoàn toàn thì dùng "Ngừng toàn bộ chia sẻ"). */
export function validateReduce(current: AccessScopes, next: AccessScopes): string | null {
  const keys = Object.keys(current) as (keyof AccessScopes)[];
  if (keys.some((k) => next[k] && !current[k])) return 'Tăng quyền cần một lần đồng ý mới.';
  if (!keys.some((k) => current[k] && !next[k])) return 'Bạn chưa bỏ quyền nào.';
  if (!keys.some((k) => next[k])) return 'Để dừng hoàn toàn, hãy chọn "Ngừng toàn bộ chia sẻ".';
  return null;
}

/** Không mời chính tài khoản của mình (so sánh không phân biệt hoa thường). Trả về message lỗi hoặc null. */
export const validateNotSelf = (recipientEmail: string, ownEmail: string | null | undefined) =>
  ownEmail && recipientEmail.trim().toLowerCase() === ownEmail.trim().toLowerCase() ? 'Bạn không thể mời chính mình.' : null;
