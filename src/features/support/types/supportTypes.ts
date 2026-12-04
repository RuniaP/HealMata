// Phản ánh, hỗ trợ và kháng nghị (prototype Flow 17). Backend CHƯA có hợp đồng này; xem docs/support-api-assumptions.md.
// Tiếp nhận chưa là kết luận. Quyết định biện pháp chưa chứng minh hoàn tiền hoặc hiệu chỉnh tài liệu đã hoàn tất.

export type CaseCategory = 'TECHNICAL' | 'PAYMENT' | 'CLINICAL' | 'PRIVACY';
export type CaseStatus = 'RECEIVED' | 'IN_REVIEW' | 'DECIDED' | 'APPEALED';
/** Biện pháp tiếp theo mà nhóm có thẩm quyền chọn. Chỉ là yêu cầu tới nhóm đó, không phải kết quả đã hoàn tất. */
export type CaseMeasure = 'NONE' | 'EXPLAIN' | 'REFUND_REVIEW' | 'AMEND_REVIEW' | 'HOLD';

export type CaseEvent = { at: string; text: string };
export type CaseAppeal = { reason: string; decision_version: number; created_at: string };

export type CaseDto = {
  case_id: string;
  category: CaseCategory;
  /** Mã lịch hoặc tham chiếu liên quan (có thể rỗng). */
  reference: string;
  description: string;
  /** Bản này chỉ lưu tên tệp minh chứng, chưa tải tệp lên. */
  attachment_name: string | null;
  status: CaseStatus;
  /** Tăng mỗi lần công bố quyết định. Kháng nghị gắn với phiên bản quyết định người dùng đã đọc. */
  version: number;
  measure: CaseMeasure;
  decision: string | null;
  appeal: CaseAppeal | null;
  history: CaseEvent[];
  created_at: string;
  updated_at: string;
};

export type CreateCaseRequest = { category: CaseCategory; reference: string; description: string; attachment_name: string | null; confirmed: boolean };
export type SupplementRequest = { text: string };
export type AppealRequest = { reason: string; decision_version: number };
