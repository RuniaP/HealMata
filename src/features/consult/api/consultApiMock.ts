import { ApiError } from '../../../services/apiClient';
import { bookingMock } from '../../booking/api/bookingApiMock';
import type { BookingDto } from '../../booking/types';
import type { ConsultDocumentDto, PacketDto, PacketScope, SessionDto } from '../types';
import type { ConsultApi } from './consultApi';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const SCOPES: PacketScope[] = ['MEDICINE', 'HEALTH', 'REPORT'];

export const consultMock = {
  packets: new Map<string, PacketDto>(),
  sessions: new Map<string, SessionDto>(),
  docs: new Map<string, ConsultDocumentDto>(),
  byKey: new Map<string, unknown>(),
  reset() {
    this.packets.clear();
    this.sessions.clear();
    this.docs.clear();
    this.byKey.clear();
  },
};

const iso = () => new Date(bookingMock.now()).toISOString();

const remembered = <T,>(key: string, fn: () => T): T => {
  if (consultMock.byKey.has(key)) return clone(consultMock.byKey.get(key) as T);
  const r = fn();
  consultMock.byKey.set(key, clone(r));
  return r;
};

const bookingOf = (id: string): BookingDto => {
  const b = bookingMock.bookings.find((x) => x.booking_id === id);
  if (!b) throw new ApiError('RESOURCE_NOT_FOUND', 404);
  return b;
};

/** Lịch bị hủy thì quyền xem packet tự thu hồi (server làm; mock tính khi đọc). */
const packetOf = (id: string): PacketDto => {
  const b = bookingOf(id);
  let p = consultMock.packets.get(id);
  if (!p) {
    p = { booking_id: id, shared: false, version: 1, scope: [], report_ids: [], shared_at: null, recipient_name: b.doctor_name };
    consultMock.packets.set(id, p);
  }
  if (b.status === 'CANCELLED' && p.shared) Object.assign(p, { shared: false, version: p.version + 1, scope: [], report_ids: [] });
  return p;
};

const sessionOf = (id: string): SessionDto => {
  bookingOf(id);
  let s = consultMock.sessions.get(id);
  if (!s) {
    s = { booking_id: id, status: 'WAITING', joined_at: null, ended_at: null, service_confirmed: false };
    consultMock.sessions.set(id, s);
  }
  return s;
};

const docOf = (id: string): ConsultDocumentDto => {
  const b = bookingOf(id);
  let d = consultMock.docs.get(id);
  if (!d) {
    d = { booking_id: id, status: 'NOT_PUBLISHED', version: 0, title: '', body: '', author_name: b.doctor_name, published_at: null, previous_versions: 0 };
    consultMock.docs.set(id, d);
  }
  return d;
};

export const consultApiMock: ConsultApi = {
  getPacket: async (id) => clone(packetOf(id)),
  // Chia sẻ: chỉ lịch đã xác nhận và phiên chưa kết thúc. Mỗi lần chia sẻ tạo phiên bản mới thay phạm vi cũ.
  sharePacket: async (id, body, key) =>
    remembered(key, () => {
      const b = bookingOf(id);
      const p = packetOf(id);
      if (b.status !== 'CONFIRMED' || sessionOf(id).status === 'ENDED') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      if (p.version !== body.expected_version) throw new ApiError('VERSION_CONFLICT', 409);
      const scope = SCOPES.filter((s) => body.scope.includes(s));
      if (scope.length === 0 || scope.length !== body.scope.length || (scope.includes('REPORT') && body.report_ids.length === 0)) throw new ApiError('VALIDATION_FAILED', 422);
      Object.assign(p, { shared: true, version: p.version + 1, scope, report_ids: scope.includes('REPORT') ? [...body.report_ids] : [], shared_at: iso() });
      return clone(p);
    }),
  // Thu hồi luôn được phép (kể cả sau khi phiên kết thúc hoặc lịch bị hủy).
  revokePacket: async (id, body, key) =>
    remembered(key, () => {
      const p = packetOf(id);
      if (!p.shared) throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      if (p.version !== body.expected_version) throw new ApiError('VERSION_CONFLICT', 409);
      Object.assign(p, { shared: false, version: p.version + 1, scope: [], report_ids: [] });
      return clone(p);
    }),
  getSession: async (id) => clone(sessionOf(id)),
  // Tham gia cần lịch đã xác nhận. Tham gia lại phiên đang gián đoạn là nối lại cùng phiên.
  joinSession: async (id, key) =>
    remembered(key, () => {
      const b = bookingOf(id);
      const s = sessionOf(id);
      if (b.status !== 'CONFIRMED' || s.status === 'ENDED') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      if (s.status === 'WAITING') s.joined_at = iso();
      s.status = 'CONNECTED';
      return clone(s);
    }),
  reconnectSession: async (id) => {
    const s = sessionOf(id);
    if (s.status === 'WAITING' || s.status === 'ENDED') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
    s.status = 'CONNECTED';
    return clone(s);
  },
  // Kết thúc kết nối chưa tự xác nhận dịch vụ hoàn tất.
  leaveSession: async (id, key) =>
    remembered(key, () => {
      const s = sessionOf(id);
      if (s.status === 'ENDED') return clone(s);
      if (s.status === 'WAITING') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      s.status = 'ENDED';
      s.ended_at = iso();
      return clone(s);
    }),
  getDocument: async (id) => {
    const d = docOf(id);
    // Bản nháp không lộ ra phía người dùng.
    return d.status === 'PUBLISHED' ? clone(d) : { ...clone(d), title: '', body: '' };
  },
};
