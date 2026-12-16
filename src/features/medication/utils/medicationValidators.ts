import type { MedicationDraft } from '../types';
import { GROUP_BACKEND } from '../../auth/utils/demoConfig';

// Theo prototype (HM-SCR-11). Trả về message lỗi hoặc null nếu hợp lệ.
const isRealDate = (v: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

export const validateMedicationName = (v: string) => {
  const t = v.trim();
  if (!t) return 'Vui lòng nhập tên thuốc';
  if (t.length > 100) return 'Tên thuốc quá dài';
  return null;
};

export const validateInstruction = (v: string) => (v.trim().length > 500 ? 'Hướng dẫn quá dài' : null);

export const validateTime = (v: string) => {
  if (!v.trim()) return 'Vui lòng nhập giờ nhắc';
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(v.trim()) ? null : 'Giờ không hợp lệ (ví dụ 20:00)';
};

export const validateStartDate = (v: string) => {
  if (!v.trim()) return 'Vui lòng nhập ngày bắt đầu';
  return isRealDate(v.trim()) ? null : 'Ngày không hợp lệ (YYYY-MM-DD)';
};

export const validateEndDate = (start: string, end: string) => {
  if (!end.trim()) return null;
  if (!isRealDate(end.trim())) return 'Ngày không hợp lệ (YYYY-MM-DD)';
  if (isRealDate(start.trim()) && end.trim() < start.trim()) return 'Ngày kết thúc phải từ ngày bắt đầu trở đi.';
  return null;
};

export const validateWeekdays = (d: MedicationDraft) =>
  d.repeat !== 'WEEKLY' ? null : GROUP_BACKEND
    ? (d.weekdays.slice().sort((a, b) => a - b).join(',') === '1,2,3,4,5' ? null : 'Backend nhóm chỉ hỗ trợ lặp thứ Hai đến thứ Sáu.')
    : (d.weekdays.length === 0 ? 'Hãy chọn ít nhất một ngày trong tuần.' : null);
