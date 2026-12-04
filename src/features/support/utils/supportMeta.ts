import { formatDateInZone, formatTimeInZone } from '../../../utils/dateTime';
import type { CaseCategory, CaseDto, CaseEvent, CaseMeasure, CaseStatus } from '../types';

const TZ = 'Asia/Ho_Chi_Minh';
export const MAX_TEXT_LENGTH = 2000;
export const MAX_REFERENCE_LENGTH = 64;
export const MAX_ATTACHMENT_LENGTH = 128;

export const CATEGORY_LABEL: Record<CaseCategory, string> = { TECHNICAL: 'Kết nối / kỹ thuật', PAYMENT: 'Thanh toán / hoàn tiền', CLINICAL: 'Nội dung chuyên môn', PRIVACY: 'Riêng tư / dữ liệu' };
export const CATEGORY_OPTIONS = (Object.keys(CATEGORY_LABEL) as CaseCategory[]).map((value) => ({ value, label: CATEGORY_LABEL[value] }));
export const STATUS_LABEL: Record<CaseStatus, string> = { RECEIVED: 'Đã tiếp nhận', IN_REVIEW: 'Đang xem xét', DECIDED: 'Có quyết định', APPEALED: 'Đang review kháng nghị' };
export const MEASURE_LABEL: Record<CaseMeasure, string> = {
  NONE: 'Chưa có quyết định',
  EXPLAIN: 'Đã cung cấp kết quả',
  REFUND_REVIEW: 'Đang chờ Finance xử lý yêu cầu hoàn',
  AMEND_REVIEW: 'Đang chờ bác sĩ review hiệu chỉnh',
  HOLD: 'Đã đặt hold chờ kiểm tra',
};

export const RECEIPT_NOTE = 'Tiếp nhận phản ánh chưa phải kết luận và chưa tự thay đổi tiền hay tài liệu.';
export const DECISION_NOTE = 'Quyết định biện pháp chưa chứng minh hoàn tiền hoặc hiệu chỉnh tài liệu đã hoàn tất. Hãy xem kết quả ở màn Hoàn tiền hoặc Tài liệu của lịch.';
export const ATTACHMENT_NOTE = 'Bản này chỉ lưu tên tệp minh chứng, chưa tải tệp lên.';
export const NO_CASE_NOTE = 'Bạn có thể gửi thông tin để chúng tôi phân tuyến xử lý.';
export const NOT_DECIDED_NOTE = 'Chỉ kháng nghị sau khi có quyết định.';
export const NEED_CONNECTION_NOTE = 'Thao tác này chưa được gửi. Bản nhập vẫn được giữ trên máy.';

export type CaseForm = { category: CaseCategory; reference: string; description: string; attachment: string; consent: boolean };
export type CaseFormErrors = Partial<Record<'description' | 'reference' | 'attachment' | 'consent', string>>;

/** Kiểm tra biểu mẫu gửi phản ánh. Mô tả và xác nhận bắt buộc; mã tham chiếu và tên tệp là tùy chọn. */
export function validateCaseForm(f: CaseForm): CaseFormErrors | null {
  const e: CaseFormErrors = {};
  if (!f.description.trim()) e.description = 'Vui lòng mô tả sự việc';
  else if (f.description.length > MAX_TEXT_LENGTH) e.description = `Mô tả tối đa ${MAX_TEXT_LENGTH} ký tự`;
  if (f.reference.length > MAX_REFERENCE_LENGTH) e.reference = `Mã tham chiếu tối đa ${MAX_REFERENCE_LENGTH} ký tự`;
  if (f.attachment.length > MAX_ATTACHMENT_LENGTH) e.attachment = `Tên tệp tối đa ${MAX_ATTACHMENT_LENGTH} ký tự`;
  if (!f.consent) e.consent = 'Hãy xác nhận đã xem lại nội dung.';
  return Object.keys(e).length ? e : null;
}

/** Bổ sung và kháng nghị dùng chung quy tắc: không rỗng, tối đa 2000 ký tự. Trả thông báo lỗi hoặc null. */
export function validateFreeText(text: string, emptyMessage: string): string | null {
  if (!text.trim()) return emptyMessage;
  if (text.length > MAX_TEXT_LENGTH) return `Tối đa ${MAX_TEXT_LENGTH} ký tự`;
  return null;
}

export const reviewRows = (f: CaseForm): [string, string][] => [
  ['Nhóm', CATEGORY_LABEL[f.category]],
  ['Tham chiếu', f.reference.trim() || 'Không có'],
  ['Minh chứng', f.attachment.trim() || 'Không có tệp'],
];

export const caseSummaryRows = (c: CaseDto): [string, string][] => [
  ['Nhóm', CATEGORY_LABEL[c.category]],
  ['Phiên bản', String(c.version)],
  ['Biện pháp', MEASURE_LABEL[c.measure]],
];

export const appealRows = (c: CaseDto): [string, string][] => [
  ['Mã ca', c.case_id],
  ['Phiên bản quyết định', String(c.version)],
  ['Kết quả', c.decision ?? 'Chưa có quyết định'],
];

/** Chỉ kháng nghị khi ca đang ở trạng thái có quyết định (chưa kháng nghị cho quyết định này). */
export const canAppeal = (c: CaseDto): boolean => c.status === 'DECIDED' && !!c.decision;

/** Tìm theo mã ca, tham chiếu hoặc mô tả (không phân biệt hoa thường). */
export const matchCase = (c: CaseDto, query: string): boolean => {
  const q = query.trim().toLowerCase();
  return !q || `${c.case_id} ${c.reference} ${c.description}`.toLowerCase().includes(q);
};

export const caseTitle = (c: CaseDto): string => `${c.case_id} · ${c.reference || 'Không có tham chiếu'}`;
export const caseSubtitle = (c: CaseDto): string => `${STATUS_LABEL[c.status]} · ${CATEGORY_LABEL[c.category]}`;
/** dd/MM/yyyy · HH:mm theo giờ Việt Nam. */
export const formatEventTime = (iso: string): string => `${formatDateInZone(iso, TZ)} · ${formatTimeInZone(iso, TZ)}`;
export const eventLine = (e: CaseEvent): string => `${formatEventTime(e.at)} · ${e.text}`;
