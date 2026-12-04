import { addDays } from '../../../utils/dateTime';

const isRealDate = (v: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

/** Tối đa 366 ngày mỗi lần xuất để tệp và thời gian tạo không quá lớn. */
export const MAX_EXPORT_DAYS = 366;

/** Khoảng ngày xuất hợp lệ: đúng định dạng, đến ngày không trước từ ngày, tối đa MAX_EXPORT_DAYS. Trả về lỗi theo từng ô, hoặc null. */
export function validateExportRange(from: string, to: string): { from?: string; to?: string } | null {
  const f = from.trim();
  const t = to.trim();
  const errors: { from?: string; to?: string } = {};
  if (!isRealDate(f)) errors.from = 'Ngày không hợp lệ (YYYY-MM-DD)';
  if (!isRealDate(t)) errors.to = 'Ngày không hợp lệ (YYYY-MM-DD)';
  if (errors.from || errors.to) return errors;
  if (t < f) return { to: 'Khoảng ngày chưa hợp lệ.' };
  if (t > addDays(f, MAX_EXPORT_DAYS - 1)) return { to: `Khoảng ngày tối đa ${MAX_EXPORT_DAYS} ngày.` };
  return null;
}

/** "XOA" không phân biệt hoa thường và dấu ("xóa" cũng được). */
export const normalizeDeleteConfirmation = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .trim()
    .toUpperCase();

export const validateDeleteConfirmation = (v: string) => (normalizeDeleteConfirmation(v) === 'XOA' ? null : 'Hãy nhập đúng XOA để xác nhận.');
