// Chuẩn bị, tham gia và tài liệu buổi tư vấn (prototype Flow 16). Backend CHƯA có hợp đồng này; xem docs/consult-api-assumptions.md.
// Packet, quyền tham gia, kết nối, xác nhận dịch vụ và tài liệu là các lớp riêng. Phiên gọi hình được mô phỏng.

export type PacketScope = 'MEDICINE' | 'HEALTH' | 'REPORT';

/** Dữ liệu chia sẻ cho MỘT lịch tư vấn (không phải quyền dài hạn). Mỗi lần chia sẻ hoặc thu hồi tăng `version`. */
export type PacketDto = {
  booking_id: string;
  shared: boolean;
  version: number;
  scope: PacketScope[];
  /** Báo cáo đã lưu được đưa vào packet (khi scope có REPORT). */
  report_ids: string[];
  shared_at: string | null;
  recipient_name: string;
};
export type SharePacketRequest = { scope: PacketScope[]; report_ids: string[]; expected_version: number };
export type RevokePacketRequest = { expected_version: number };

export type SessionStatus = 'WAITING' | 'CONNECTED' | 'INTERRUPTED' | 'ENDED';
export type SessionDto = {
  booking_id: string;
  status: SessionStatus;
  joined_at: string | null;
  ended_at: string | null;
  /** Bác sĩ đã xác nhận dịch vụ hoàn tất. Tách riêng với kết thúc kết nối và công bố tài liệu. */
  service_confirmed: boolean;
};

export type DocumentStatus = 'NOT_PUBLISHED' | 'PUBLISHED';
/** Người dùng chỉ thấy tài liệu đã công bố; bản nháp không lộ ra. */
export type ConsultDocumentDto = {
  booking_id: string;
  status: DocumentStatus;
  version: number;
  title: string;
  body: string;
  author_name: string;
  published_at: string | null;
  /** Số phiên bản cũ được bảo lưu sau hiệu chỉnh. */
  previous_versions: number;
};
