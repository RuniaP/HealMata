import { dateInZone, formatTimeInZone, zonedDateTimeToIso } from '../../../utils/dateTime';
import type { DoseEventDto, DoseEventRequest, DoseOccurrenceDto } from '../types';

// Hiệu chỉnh lần dùng (prototype HM-SCR-13 · s13-edit, popup HM-POP-03). Hiệu chỉnh tạo một sự kiện MỚI, bản gốc và dấu vết được giữ.
export type AmendStatus = 'CONFIRMED' | 'RETRACTED';

export const AMEND_STATUS_OPTIONS: { value: AmendStatus; label: string }[] = [
  { value: 'CONFIRMED', label: 'Đã xác nhận' },
  { value: 'RETRACTED', label: 'Bỏ xác nhận nhầm' },
];

export const amendStatusLabel = (s: AmendStatus) => AMEND_STATUS_OPTIONS.find((o) => o.value === s)?.label ?? '';

export const DEFAULT_AMEND_REASON = 'Sửa thời điểm nhập nhầm';
export const AMEND_NOTE = 'Bản gốc giữ nguyên tác giả và dấu vết. Hiệu chỉnh tạo một sự kiện mới.';
export const RETRACT_NOTE = 'Bỏ xác nhận nhầm không kết luận rằng bạn chưa dùng thuốc.';

export type AmendDraft = { time: string; status: AmendStatus; reason: string };

export const validateReportedTime = (v: string) => {
  if (!v.trim()) return 'Vui lòng nhập thời điểm tự báo';
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(v.trim()) ? null : 'Giờ không hợp lệ (ví dụ 08:10)';
};

export const validateAmendReason = (v: string) => {
  const t = v.trim();
  if (!t) return 'Vui lòng nhập lý do hiệu chỉnh';
  return t.length > 200 ? 'Lý do quá dài' : null;
};

/** Thời điểm tự báo (ISO có offset) của lần dùng, ghép từ ngày của lần dùng và giờ người dùng nhập. */
export const reportedAtFor = (occ: Pick<DoseOccurrenceDto, 'scheduled_at'>, time: string, tz: string) =>
  zonedDateTimeToIso(dateInZone(occ.scheduled_at, tz), time.trim(), tz);

/** Thời điểm tự báo không được ở tương lai. Trả về message lỗi hoặc null. */
export const validateReportedNotFuture = (occ: Pick<DoseOccurrenceDto, 'scheduled_at'>, time: string, tz: string, now = Date.now()) =>
  new Date(reportedAtFor(occ, time, tz)).getTime() > now ? 'Thời điểm tự báo không được ở tương lai' : null;

/** Giá trị ban đầu của form hiệu chỉnh: thời điểm tự báo hiện tại của lần dùng. */
export const initialAmendDraft = (occ: DoseOccurrenceDto, tz: string): AmendDraft => ({
  time: occ.current_event?.reported_taken_at ? formatTimeInZone(occ.current_event.reported_taken_at, tz) : formatTimeInZone(occ.scheduled_at, tz),
  status: 'CONFIRMED',
  reason: DEFAULT_AMEND_REASON,
});

/** Lệnh gửi lên server: hiệu chỉnh giờ (AMEND_TAKEN) hoặc bỏ xác nhận nhầm (RETRACT_CONFIRMATION). */
export function buildAmendRequest(occ: DoseOccurrenceDto, draft: AmendDraft, tz: string): DoseEventRequest {
  if (draft.status === 'RETRACTED') {
    return { type: 'RETRACT_CONFIRMATION', expected_version: occ.version, reason: draft.reason.trim() };
  }
  return { type: 'AMEND_TAKEN', expected_version: occ.version, reported_taken_at: reportedAtFor(occ, draft.time, tz), reason: draft.reason.trim() };
}

/** Khóa nội dung lệnh: đổi nội dung thì phải dùng Idempotency-Key mới (cùng khóa + nội dung khác bị OPERATION_KEY_REUSED). */
export const amendSignature = (req: DoseEventRequest) => JSON.stringify([req.type, req.expected_version, req.reported_taken_at ?? null, req.reason ?? null]);

/** Dòng \"Trước\" và \"Sau\" của popup HM-POP-03. */
export const amendBeforeLabel = (occ: DoseOccurrenceDto, tz: string) =>
  `${occ.current_event?.reported_taken_at ? formatTimeInZone(occ.current_event.reported_taken_at, tz) : '--:--'} · Đã xác nhận`;
export const amendAfterLabel = (draft: AmendDraft) => `${draft.time.trim()} · ${amendStatusLabel(draft.status)}`;

/** Nhãn một sự kiện trong dấu vết cập nhật: \"Xác nhận\", \"Hiệu chỉnh: lý do\", \"Bỏ xác nhận nhầm: lý do\". */
export function doseEventLabel(e: Pick<DoseEventDto, 'type' | 'reason'>): string {
  const reason = e.reason ? `: ${e.reason}` : '';
  if (e.type === 'CONFIRM_TAKEN') return 'Xác nhận';
  if (e.type === 'AMEND_TAKEN') return `Hiệu chỉnh${reason}`;
  if (e.type === 'RETRACT_CONFIRMATION') return `Bỏ xác nhận nhầm${reason}`;
  return e.type;
}
