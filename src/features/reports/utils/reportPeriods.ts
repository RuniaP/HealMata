import { addDays } from '../../../utils/dateTime';
import type { ReportRange } from '../types';

export const REPORT_PERIODS = [3, 7, 30, 60, 90] as const;
export const DEFAULT_PERIOD = 30;

export const rangeFor = (days: number, to: string): ReportRange => ({ from: addDays(to, 1 - days), to, days });

const isRealDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v;

/** Kỳ báo cáo hợp lệ: đúng số ngày của kỳ đã chọn và ngày kết thúc không sau hôm nay. Trả về lỗi theo ô, hoặc null. */
export function validateReportRange(days: number, from: string, to: string, today: string): { period?: string; from?: string; to?: string } | null {
  const f = from.trim();
  const t = to.trim();
  if (!(REPORT_PERIODS as readonly number[]).includes(days)) return { period: 'Chọn một kỳ báo cáo hợp lệ' };
  if (!isRealDate(f)) return { from: 'Ngày không hợp lệ (YYYY-MM-DD)' };
  if (!isRealDate(t)) return { to: 'Ngày không hợp lệ (YYYY-MM-DD)' };
  const span = Math.round((Date.parse(`${t}T12:00:00Z`) - Date.parse(`${f}T12:00:00Z`)) / 86400000) + 1;
  if (span !== days || t > today) return { to: `Chọn đúng khoảng ${days} ngày và ngày kết thúc không sau hôm nay (${today}).` };
  return null;
}
