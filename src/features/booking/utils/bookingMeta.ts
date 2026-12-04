import { addDays, formatDateInZone, formatTimeInZone, zonedDateTimeToIso } from '../../../utils/dateTime';
import { formatVnd } from '../../plus/utils/plusMeta';
import type { BookingDto, BookingPolicyDto, BookingStatus, DoctorDto, QuoteDto, RefundDto, RefundStatus } from '../types';

export const BOOKING_TZ = 'Asia/Ho_Chi_Minh';
/** Khung giờ tư vấn 30 phút (giờ Việt Nam, UTC+7). */
export const SLOTS: { slot: string; label: string }[] = [
  { slot: '09:00', label: '09:00 – 09:30' },
  { slot: '14:30', label: '14:30 – 15:00' },
  { slot: '16:00', label: '16:00 – 16:30' },
];
export const HOLD_MINUTES = 5;
/** Chính sách mẫu: đổi hoặc hủy tự phục vụ được đến 2 giờ trước lịch hẹn. */
export const CHANGE_WINDOW_HOURS = 2;
export const CHANGE_WINDOW_MS = CHANGE_WINDOW_HOURS * 60 * 60 * 1000;
export const HOLD_MS = HOLD_MINUTES * 60 * 1000;

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = { CONFIRMED: 'Đã xác nhận', PENDING: 'Chưa xác nhận', CANCELLED: 'Đã hủy' };

export const REFUND_STATUS_LABEL: Record<RefundStatus, string> = { REQUESTED: 'Đã nhận yêu cầu', PROCESSING: 'Đang xử lý', VERIFIED: 'Đã xác minh hoàn tiền' };
export const CANCEL_NOTE = 'Lịch sẽ bị hủy sau khi được chấp nhận. Yêu cầu hoàn tiền được theo dõi riêng; chưa có nghĩa tiền đã về.';
export const REFUND_NOTE = 'Ngân hàng có thể ghi có sau thời điểm bên thanh toán xác nhận hoàn. Đã xác minh hoàn tiền chưa có nghĩa là tiền đã về tài khoản của bạn.';
export const CHANGE_KEEP_NOTE = 'Lịch hiện tại vẫn được giữ cho đến khi thay đổi thành công.';

export const POLICY_NOTE = 'Chính sách mẫu để test: đổi lịch trước 2 giờ không thêm phí; hủy trước 2 giờ hoàn đủ phí. Kết quả hoàn tiền cần xác minh riêng.';
export const BEFORE_BOOKING_NOTE = 'Bạn được xem phí, chính sách đổi hủy và phạm vi chia sẻ trước khi xác nhận. Tư vấn từ xa không thay thế xử trí cấp cứu.';
export const ABOUT_DOCTOR_NOTE = 'Hỗ trợ trao đổi về các vấn đề sức khỏe thông thường và hướng dẫn chăm sóc phù hợp trong phạm vi chuyên môn.';

/** Tìm theo tên hoặc chuyên khoa, không phân biệt hoa thường. Không tự chọn thay bác sĩ khi không có kết quả. */
export const matchesDoctor = (d: Pick<DoctorDto, 'name' | 'specialty'>, query: string) => {
  const q = query.trim().toLocaleLowerCase();
  return !q || `${d.name} ${d.specialty}`.toLocaleLowerCase().includes(q);
};

export const doctorInitials = (name: string) =>
  name
    .replace(/^BS\.?\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

/** Thời điểm bắt đầu khung giờ (ISO có offset UTC+7). */
export const slotStartIso = (date: string, slot: string) => zonedDateTimeToIso(date, slot, BOOKING_TZ);

const isRealDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v;

export type SlotFormErrors = { patient?: string; date?: string; slot?: string; reason?: string; consent?: string };
/** Kiểm tra biểu mẫu chọn người khám và khung giờ. Trả về lỗi theo ô hoặc null. */
export function validateSlotForm(v: { patientProfileId: string; date: string; slot: string; reason: string; confirmed: boolean }, now = new Date()): SlotFormErrors | null {
  const e: SlotFormErrors = {};
  if (!v.patientProfileId) e.patient = 'Chọn người được tư vấn';
  if (!isRealDate(v.date.trim())) e.date = 'Ngày không hợp lệ (YYYY-MM-DD)';
  else if (!SLOTS.some((s) => s.slot === v.slot)) e.slot = 'Chọn một khung giờ';
  else if (new Date(slotStartIso(v.date.trim(), v.slot)).getTime() <= now.getTime()) e.date = 'Khung giờ này đã qua. Hãy chọn thời điểm sau.';
  if (!v.reason.trim()) e.reason = 'Vui lòng nhập lý do tư vấn';
  else if (v.reason.trim().length > 500) e.reason = 'Lý do quá dài';
  if (!v.confirmed) e.consent = 'Hãy xác nhận đúng người được tư vấn.';
  return Object.keys(e).length ? e : null;
}

export const defaultBookingDate = (now = new Date()) => addDays(new Date(now.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10), 1);

export const quoteRows = (q: QuoteDto): [string, string][] => [
  ['Bác sĩ', q.doctor_name],
  ['Người được tư vấn', q.patient_name],
  ['Người đặt / trả tiền', q.payer_name],
  ['Ngày giờ', `${q.date} · ${q.slot}`],
  ['Múi giờ', 'Việt Nam · UTC+7'],
  ['Phí dịch vụ', formatVnd(q.fee_vnd)],
  ['Tổng thanh toán', formatVnd(q.total_vnd)],
];

export const bookingRows = (b: BookingDto): [string, string][] => [
  ['Mã lịch', b.booking_id],
  ['Người được tư vấn', b.patient_name],
  ['Bác sĩ', b.doctor_name],
  ['Ngày', formatBookingDate(b.date)],
  ['Khung giờ', `${b.slot} · UTC+7`],
  ['Trạng thái', BOOKING_STATUS_LABEL[b.status]],
];

/** dd/MM/yyyy từ YYYY-MM-DD. */
export const formatBookingDate = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;

/** Hạn đổi hoặc hủy, giờ Việt Nam: "HH:mm dd/MM/yyyy". */
export const formatDeadline = (iso: string) => `${formatTimeInZone(iso, BOOKING_TZ)} ${formatDateInZone(iso, BOOKING_TZ)}`;

/** Kiểm tra biểu mẫu chọn lịch thay thế: như đặt mới, và phải khác lịch hiện tại. Người được tư vấn giữ nguyên. */
export function validateChangeForm(v: { date: string; slot: string; reason: string; confirmed: boolean }, current: { date: string; slot: string }, now = new Date()): SlotFormErrors | null {
  const e: SlotFormErrors = { ...validateSlotForm({ ...v, patientProfileId: 'keep' }, now) };
  if (!e.date && !e.slot && v.date.trim() === current.date && v.slot === current.slot) e.slot = 'Chọn khung giờ khác lịch hiện tại';
  return Object.keys(e).length ? e : null;
}

export const policyRows = (p: BookingPolicyDto): [string, string][] => [
  ['Đổi giờ', p.can_change ? (p.change_fee_vnd > 0 ? `Phí đổi ${formatVnd(p.change_fee_vnd)}` : 'Không thêm phí theo chính sách mẫu') : 'Không đổi được ở bước này'],
  ['Hủy lịch', p.can_cancel ? `Dự kiến hoàn ${formatVnd(p.refund_vnd)}` : 'Không hủy được ở bước này'],
  ['Tiền về tài khoản', 'Theo kết quả xác minh hoàn tiền'],
];

export const refundRows = (b: BookingDto, r: RefundDto): [string, string][] => [
  ['Tham chiếu', r.reference],
  ['Số tiền', formatVnd(r.amount_vnd)],
  ['Nguồn tiền', 'Kênh thanh toán ban đầu'],
  ['Lịch', b.status === 'CANCELLED' ? 'Đã hủy' : 'Kiểm tra chi tiết lịch'],
];

/** Thời gian giữ chỗ còn lại, dạng m:ss; hết hạn thì null. */
export function holdRemaining(expiresAt: string, now = Date.now()): string | null {
  const ms = new Date(expiresAt).getTime() - now;
  if (ms <= 0) return null;
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export { formatVnd };
