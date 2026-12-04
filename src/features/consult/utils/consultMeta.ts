import { formatDateInZone, formatTimeInZone } from '../../../utils/dateTime';
import { BOOKING_TZ } from '../../booking/utils/bookingMeta';
import type { ConsultDocumentDto, PacketDto, PacketScope, SessionDto } from '../types';

export const PACKET_SCOPES: PacketScope[] = ['MEDICINE', 'HEALTH', 'REPORT'];
/** Nhãn ô chọn ở màn Chuẩn bị buổi tư vấn (prototype HM-SCR-59). */
export const PACKET_CHECK_LABEL: Record<PacketScope, string> = { MEDICINE: 'Lịch thuốc hiện tại', HEALTH: 'Ghi nhận sức khỏe 7 ngày', REPORT: 'Báo cáo tóm tắt sẵn sàng' };
export const PACKET_SCOPE_LABEL: Record<PacketScope, string> = { MEDICINE: 'Thuốc', HEALTH: 'Sức khỏe', REPORT: 'Báo cáo' };
export const PACKET_PURPOSE = 'Chuẩn bị và tư vấn theo lịch';

export const PACKET_VISIBILITY_NOTE = 'Chỉ bác sĩ được phân công cho lịch này có thể xem packet đang hiệu lực.';
export const PACKET_SHARE_NOTE = 'Packet có phiên bản riêng. Việc chia sẻ không tạo quyền dài hạn cho hồ sơ.';
export const PACKET_REVOKE_NOTE = 'Ngừng quyền xem packet cho lịch này. Bản đã tải ngoài app và hồ sơ phải lưu có vòng đời riêng.';
export const PACKET_OWNER_ONLY_NOTE = 'Chỉ chủ hồ sơ mới chia sẻ dữ liệu cho buổi tư vấn. Người chăm sóc vẫn kiểm tra thiết bị và tham gia được.';
export const NO_READY_REPORT_NOTE = 'Chưa có báo cáo sẵn sàng của hồ sơ này để chia sẻ.';
export const DEVICE_SIM_NOTE = 'Camera, micro và cuộc gọi trong bản này là mô phỏng; ứng dụng không thu âm hoặc thu hình.';
export const CALL_NOTE = 'Nối lại cùng phiên và cùng lịch. Kết thúc kỹ thuật chưa tự xác nhận dịch vụ đã hoàn tất.';
export const AFTER_NOTE = 'Tài liệu tư vấn không tự tạo hoặc sửa lịch thuốc và dữ liệu sức khỏe của bạn.';
export const DOCUMENT_PENDING_NOTE = 'Bạn chỉ xem được tài liệu sau khi bác sĩ review và công bố.';
export const NEED_CONFIRMED_NOTE = 'Cần lịch đã xác nhận để tham gia.';

/** Tên các nhóm dữ liệu theo thứ tự cố định, hoặc "Chưa chọn". */
export const scopeLabels = (scope: PacketScope[]): string => {
  const names = PACKET_SCOPES.filter((s) => scope.includes(s)).map((s) => PACKET_SCOPE_LABEL[s]);
  return names.length ? names.join(', ') : 'Chưa chọn';
};

export const packetPillLabel = (p: PacketDto): string => (p.shared ? `Đã chia sẻ packet phiên bản ${p.version}` : p.version > 1 ? 'Đã thu hồi quyền xem packet' : 'Chưa chia sẻ');

/** Nội dung popup HM-POP-19 "Chia sẻ cho buổi tư vấn này?". */
export const packetShareRows = (doctorName: string, scope: PacketScope[]): [string, string][] => [
  ['Người nhận', doctorName],
  ['Phạm vi', scopeLabels(scope)],
  ['Mục đích', PACKET_PURPOSE],
];

export type PacketChecks = { MEDICINE: boolean; HEALTH: boolean; REPORT: boolean };
export const DEFAULT_PACKET_CHECKS: PacketChecks = { MEDICINE: true, HEALTH: true, REPORT: false };
export const checksFromScope = (scope: PacketScope[]): PacketChecks => ({ MEDICINE: scope.includes('MEDICINE'), HEALTH: scope.includes('HEALTH'), REPORT: scope.includes('REPORT') });

/** Gom ô chọn thành yêu cầu chia sẻ. Phải chọn ít nhất một nhóm; báo cáo chỉ lấy khi có báo cáo sẵn sàng. */
export function buildPacketRequest(checks: PacketChecks, readyReportIds: string[]): { scope: PacketScope[]; report_ids: string[] } | { error: string } {
  const scope = PACKET_SCOPES.filter((s) => checks[s] && (s !== 'REPORT' || readyReportIds.length > 0));
  if (scope.length === 0) return { error: 'Hãy chọn ít nhất một nhóm dữ liệu để chia sẻ.' };
  return { scope, report_ids: scope.includes('REPORT') ? [...readyReportIds] : [] };
}

export const deviceRows = (mic: boolean, camera: boolean, offline: boolean): [string, string][] => [
  ['Micro', mic ? 'Sẵn sàng' : 'Đang tắt'],
  ['Camera', camera ? 'Sẵn sàng' : 'Đang tắt'],
  ['Mạng', offline ? 'Chưa kết nối' : 'Kết nối ổn định'],
];

export const formatElapsed = (ms: number): string => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  return `${String(m).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

export const callStatusText = (s: SessionDto, now: number): string => {
  if (s.status === 'INTERRUPTED') return 'Kết nối gián đoạn · đang chờ nối lại';
  if (s.status === 'CONNECTED') return `Đã kết nối · ${formatElapsed(s.joined_at ? now - new Date(s.joined_at).getTime() : 0)}`;
  return s.status === 'ENDED' ? 'Đã kết thúc' : 'Chưa tham gia';
};

export const sessionRows = (s: SessionDto, d: ConsultDocumentDto): [string, string][] => [
  ['Kết nối', s.status === 'ENDED' ? 'Đã kết thúc' : s.status === 'CONNECTED' ? 'Đang diễn ra' : s.status === 'INTERRUPTED' ? 'Gián đoạn · có thể nối lại' : 'Chưa kết thúc'],
  ['Dịch vụ', s.service_confirmed ? 'Đã xác nhận hoàn tất' : 'Đang chờ xác nhận'],
  ['Tài liệu', d.status === 'PUBLISHED' ? 'Đã công bố' : 'Chưa công bố'],
];

/** dd/MM/yyyy · HH:mm theo giờ Việt Nam. */
export const formatPublished = (iso: string): string => `${formatDateInZone(iso, BOOKING_TZ)} · ${formatTimeInZone(iso, BOOKING_TZ)}`;

export const documentPill = (d: ConsultDocumentDto): string => `Đã công bố · v${d.version}`;
export const documentRows = (d: ConsultDocumentDto): [string, string][] => [
  ['Tác giả', d.author_name],
  ['Lịch', d.booking_id],
  ['Công bố', d.published_at ? formatPublished(d.published_at) : '—'],
];
export const documentFilename = (d: ConsultDocumentDto): string => `HealMata-tai-lieu-v${d.version}.txt`;
export const documentText = (d: ConsultDocumentDto): string => `${d.title}\nPhiên bản ${d.version} · ${d.author_name} · Lịch ${d.booking_id}\n\n${d.body}\n`;

/** Chủ hồ sơ của người được tư vấn mới được chia sẻ packet. Lịch cũ chưa có mã hồ sơ thì để server quyết định. */
export const ownsPatientProfile = (profiles: { profileId: string; access?: unknown }[], patientProfileId?: string): boolean =>
  !patientProfileId || profiles.some((p) => p.profileId === patientProfileId && !p.access);
