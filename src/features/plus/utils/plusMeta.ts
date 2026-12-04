import { addDays } from '../../../utils/dateTime';
import type { EntitlementDto, PlusStatus, StoreResult } from '../types';

export const PLUS_PRICE_VND = 59000;
export const PLUS_STATUS_LABEL: Record<PlusStatus, string> = {
  INACTIVE: 'Chưa có gói',
  PENDING: 'Đang xác minh',
  ACTIVE: 'Đang hiệu lực',
  CANCELLED: 'Đã hủy gia hạn',
  REFUNDED: 'Giao dịch đã hoàn / thu hồi',
};

/** 59.000 đ */
export const formatVnd = (v: number) => `${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} đ`;

/** 27/11/2026 từ 2026-11-27. */
export const formatDmy = (ymd: string) => `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}`;

/** Cộng một tháng theo lịch; ngày cuối tháng ngắn hơn thì lùi về ngày cuối tháng (31/1 → 28/2). */
export function addMonths(ymd: string, n = 1): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const total = m - 1 + n;
  const year = y + Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12;
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

/** Còn trong kỳ đã thanh toán (đã xác minh, chưa quá hạn). Hủy gia hạn không làm mất quyền lợi trong kỳ. */
export const isEntitled = (e: Pick<EntitlementDto, 'verified' | 'expires_on' | 'status'>, today: string) =>
  e.verified && (e.status === 'ACTIVE' || e.status === 'CANCELLED') && !!e.expires_on && e.expires_on >= today;

/** Đã có gói đang chờ xác minh hoặc còn hiệu lực: không mua thêm. */
export const hasOpenPlan = (e: EntitlementDto, today: string) => e.status === 'PENDING' || isEntitled(e, today);

export const entitlementRows = (e: EntitlementDto): [string, string][] => [
  ['Tham chiếu', e.transaction_ref ?? 'Chưa có'],
  ['Quyền lợi', e.verified && e.expires_on ? `Được sử dụng đến ${formatDmy(e.expires_on)}` : 'Chưa được kích hoạt'],
  ['Gia hạn', e.renew ? 'Đang bật' : 'Đã tắt'],
];

export const validateReceipt = (v: string) => {
  const t = v.trim();
  if (!t) return 'Vui lòng nhập mã giao dịch cửa hàng';
  return /^[A-Za-z0-9._-]{4,64}$/.test(t) ? null : 'Mã giao dịch chỉ gồm chữ, số, dấu chấm, gạch ngang và gạch dưới (4–64 ký tự)';
};

export const STORE_RESULT_OPTIONS: { value: StoreResult; label: string }[] = [
  { value: 'found', label: 'Tìm thấy giao dịch hợp lệ' },
  { value: 'missing', label: 'Không có giao dịch' },
  { value: 'revoked', label: 'Đã hoàn / thu hồi' },
];

/** Thông báo sau khi khôi phục, theo trạng thái nhận được. */
export function restoreMessage(status: PlusStatus): string {
  if (status === 'ACTIVE' || status === 'CANCELLED') return 'Đã khôi phục quyền lợi cho tài khoản này.';
  if (status === 'REFUNDED') return 'Giao dịch đã được hoàn hoặc thu hồi nên không khôi phục quyền lợi.';
  if (status === 'PENDING') return 'Đã nhận giao dịch, đang chờ xác minh.';
  return 'Không tìm thấy giao dịch hợp lệ cho tài khoản này.';
}

export { addDays };
