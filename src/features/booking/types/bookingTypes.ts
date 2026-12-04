// Chọn bác sĩ và đặt lịch (prototype Flow 14). Backend chưa có hợp đồng: xem docs/booking-api-assumptions.md.

export type DoctorDto = {
  doctor_id: string;
  name: string;
  specialty: string;
  experience: string;
  /** Điểm đánh giá, dữ liệu minh họa. */
  rating: string;
  price_vnd: number;
};

export type SlotDto = { slot: string; label: string; available: boolean };

export type QuoteDto = {
  doctor_name: string;
  patient_name: string;
  payer_name: string;
  date: string;
  slot: string;
  timezone: 'Asia/Ho_Chi_Minh';
  fee_vnd: number;
  total_vnd: number;
};

export type HoldStatus = 'HELD' | 'EXPIRED' | 'CONVERTED';
export type HoldDto = {
  hold_id: string;
  doctor_id: string;
  patient_profile_id: string;
  patient_name: string;
  date: string;
  slot: string;
  reason: string;
  status: HoldStatus;
  /** Giữ chỗ hết hạn lúc này (5 phút kể từ khi giữ). */
  expires_at: string;
  quote: QuoteDto;
};

export type BookingStatus = 'CONFIRMED' | 'PENDING' | 'CANCELLED';
export type RefundStatus = 'REQUESTED' | 'PROCESSING' | 'VERIFIED';
export type RefundDto = { status: RefundStatus; reference: string; amount_vnd: number };
export type BookingDto = {
  booking_id: string;
  doctor_id: string;
  doctor_name: string;
  patient_name: string;
  date: string;
  slot: string;
  /** Hồ sơ của người được tư vấn (dùng để biết ai được chia sẻ dữ liệu cho buổi tư vấn). */
  patient_profile_id?: string;
  /** Lý do tư vấn đã nhập khi đặt (điền sẵn khi đổi lịch). */
  reason?: string;
  status: BookingStatus;
  version: number;
  payment_ref: string | null;
  refund: RefundDto | null;
  created_at: string;
};

export type HoldRequest = {
  doctor_id: string;
  patient_profile_id: string;
  /** Tên hiển thị; server lấy từ hồ sơ, bản giả lập dùng giá trị này. */
  patient_name: string;
  payer_name: string;
  date: string;
  slot: string;
  reason: string;
  /** Người đặt đã xác nhận đúng người được tư vấn (bắt buộc). */
  confirmed_patient: boolean;
};

/** Kết quả cổng thanh toán. "confirmed": thanh toán thành công; "pending": đã trả nhưng chưa tạo được lịch. Chỉ bản giả lập dùng. */
export type SimulatedPayResult = 'confirmed' | 'pending';
export type PayRequest = { simulated_result?: SimulatedPayResult };
export type PayResponse = { payment_ref: string; hold: HoldDto; booking: BookingDto };

export type BookingDraft = { patientProfileId: string; date: string; slot: string; reason: string; confirmed: boolean };

/** Điều kiện đổi và hủy do server tính (Flow 15). App chỉ hiển thị, không tự suy ra tiền. */
export type BookingBlockedReason = 'NOT_CONFIRMED' | 'WINDOW_CLOSED';
export type BookingPolicyDto = {
  booking_id: string;
  version: number;
  can_change: boolean;
  can_cancel: boolean;
  /** Hạn đổi hoặc hủy tự phục vụ (chính sách mẫu: 2 giờ trước lịch hẹn). */
  deadline_at: string;
  change_fee_vnd: number;
  /** Số tiền dự kiến hoàn nếu hủy bây giờ; chưa phải tiền đã về. */
  refund_vnd: number;
  blocked_reason: BookingBlockedReason | null;
};

export type RescheduleRequest = {
  date: string;
  slot: string;
  reason: string;
  /** Người đổi đã xác nhận đúng người được tư vấn (bắt buộc). */
  confirmed_patient: boolean;
  /** Phiên bản lịch lúc xem; lệch thì server trả VERSION_CONFLICT. */
  expected_version: number;
};
export type CancelRequest = { expected_version: number };
