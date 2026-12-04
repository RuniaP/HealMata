import type { HealthMetric } from '../types';

// Theo prototype (HM-SCR-15 measure): huyết áp cần đủ hai thành phần, các chỉ số khác là số.
export function validateMeasureValue(metric: HealthMetric, raw: string): string | null {
  const value = raw.trim();
  if (!value) return 'Vui lòng nhập giá trị';
  if (metric === 'BLOOD_PRESSURE') {
    const m = /^(\d+)\s*\/\s*(\d+)$/.exec(value);
    if (!m) return 'Nhập đủ hai thành phần, ví dụ 118 / 76.';
    return Number(m[1]) > 0 && Number(m[2]) > 0 ? null : 'Giá trị chưa hợp lệ.';
  }
  const n = Number(value.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? null : 'Giá trị số chưa hợp lệ.';
}

/** Chuẩn hóa giá trị trước khi lưu: huyết áp "118/76" → "118 / 76", số dùng dấu chấm. */
export function normalizeMeasureValue(metric: HealthMetric, raw: string): string {
  const value = raw.trim();
  if (metric === 'BLOOD_PRESSURE') return value.replace(/\s*\/\s*/, ' / ');
  return String(Number(value.replace(',', '.')));
}

export const validateReason = (v: string) => (v.trim() ? null : 'Vui lòng nhập lý do sửa');
