import { dateInZone, zonedDateTimeToIso } from '../../../utils/dateTime';

export const validateCareTitle = (v: string) => {
  const t = v.trim();
  if (!t) return 'Vui lòng nhập tên việc';
  return t.length > 100 ? 'Tên việc quá dài' : null;
};
export const validateCareNote = (v: string) => (v.trim().length > 500 ? 'Nội dung quá dài' : null);

/** Thời hạn tùy chọn, dạng "YYYY-MM-DD HH:mm" (theo múi giờ của hồ sơ), không ở quá khứ. */
export function validateCareDue(v: string, tz: string, now = new Date()): string | null {
  const t = v.trim();
  if (!t) return null;
  const m = /^(\d{4}-\d{2}-\d{2})[ T]([01]\d|2[0-3]):([0-5]\d)$/.exec(t);
  if (!m) return 'Thời hạn không hợp lệ (YYYY-MM-DD HH:mm)';
  const check = new Date(`${m[1]}T12:00:00Z`);
  if (Number.isNaN(check.getTime()) || check.toISOString().slice(0, 10) !== m[1]) return 'Ngày không hợp lệ';
  return new Date(zonedDateTimeToIso(m[1], `${m[2]}:${m[3]}`, tz)).getTime() < now.getTime() ? 'Thời hạn không được ở quá khứ' : null;
}

/** ISO có offset từ chuỗi thời hạn đã kiểm tra; rỗng thì null. */
export function parseCareDue(v: string, tz: string): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})$/.exec(v.trim());
  return m ? zonedDateTimeToIso(m[1], m[2], tz) : null;
}

export const validateInvitee = (id: string) => (id ? null : 'Chọn người nhận việc');
export const validateHandoffRecipient = (id: string, candidates: { id: string }[]) => (candidates.some((c) => c.id === id) ? null : 'Chọn người khác còn đủ quyền nhận việc.');

export const defaultDueText = (tz: string, now = new Date()) => `${dateInZone(new Date(now.getTime() + 86400000).toISOString(), tz)} 09:00`;
