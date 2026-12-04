import { ApiError } from '../../../services/apiClient';
import type { BookingDto, BookingPolicyDto, DoctorDto, HoldDto, HoldRequest, PayResponse, SlotDto } from '../types';
import { CHANGE_WINDOW_MS, HOLD_MS, SLOTS, defaultBookingDate, slotStartIso } from '../utils/bookingMeta';
import type { BookingApi } from './bookingApi';

// Hồ sơ bác sĩ minh họa (dữ liệu mẫu, không phải người thật).
export const DOCTORS: DoctorDto[] = [
  { doctor_id: 'dr_cindy', name: 'BS. Cindy Hoa', specialty: 'Nội tổng quát', experience: '15 năm kinh nghiệm', rating: '4.9', price_vnd: 240000 },
  { doctor_id: 'dr_laura', name: 'BS. Laura Kim', specialty: 'Chăm sóc ban đầu', experience: '9 năm kinh nghiệm', rating: '4.8', price_vnd: 240000 },
  { doctor_id: 'dr_chris', name: 'BS. Chris Tan', specialty: 'Y học gia đình', experience: '12 năm kinh nghiệm', rating: '4.7', price_vnd: 240000 },
];
/** Khung giờ luôn kín trong bản giả lập, để thử nhánh "không còn chỗ". */
const ALWAYS_BUSY = new Set(['dr_laura|09:00']);

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export const bookingMock = {
  holds: [] as HoldDto[],
  bookings: [] as BookingDto[],
  seq: 1,
  byKey: new Map<string, unknown>(),
  now: () => Date.now(),
  reset() {
    this.holds = [];
    this.bookings = [];
    this.seq = 1;
    this.byKey.clear();
    this.now = () => Date.now();
  },
};

const remembered = <T,>(key: string, fn: () => T): T => {
  if (bookingMock.byKey.has(key)) return clone(bookingMock.byKey.get(key) as T);
  const r = fn();
  bookingMock.byKey.set(key, clone(r));
  return r;
};

const doctor = (id: string) => {
  const d = DOCTORS.find((x) => x.doctor_id === id);
  if (!d) throw new ApiError('RESOURCE_NOT_FOUND', 404);
  return d;
};

/** Hết hạn giữ chỗ được cập nhật khi đọc. */
const refresh = () => {
  for (const h of bookingMock.holds) if (h.status === 'HELD' && new Date(h.expires_at).getTime() <= bookingMock.now()) h.status = 'EXPIRED';
};

/** Khung giờ đã có người giữ chỗ còn hiệu lực hoặc đã có lịch (đang chờ hoặc xác nhận). */
function taken(doctorId: string, date: string, slot: string, exceptHoldId?: string): boolean {
  if (ALWAYS_BUSY.has(`${doctorId}|${slot}`)) return true;
  refresh();
  const heldElsewhere = bookingMock.holds.some((h) => h.hold_id !== exceptHoldId && h.status === 'HELD' && h.doctor_id === doctorId && h.date === date && h.slot === slot);
  const booked = bookingMock.bookings.some((b) => b.status !== 'CANCELLED' && b.doctor_id === doctorId && b.date === date && b.slot === slot);
  return heldElsewhere || booked;
}

const findBooking = (id: string) => {
  const b = bookingMock.bookings.find((x) => x.booking_id === id);
  if (!b) throw new ApiError('RESOURCE_NOT_FOUND', 404);
  return b;
};

/** Hạn đổi hoặc hủy tự phục vụ: 2 giờ trước giờ bắt đầu (chính sách mẫu). */
const deadlineMs = (b: BookingDto) => new Date(slotStartIso(b.date, b.slot)).getTime() - CHANGE_WINDOW_MS;
const windowOpen = (b: BookingDto) => bookingMock.now() < deadlineMs(b);

const newRefund = (b: BookingDto) => ({ status: 'REQUESTED' as const, reference: `REF-${String(bookingMock.seq++).padStart(3, '0')}`, amount_vnd: doctor(b.doctor_id).price_vnd });

/** Lịch đã hủy nhả chỗ: giữ chỗ gắn với lịch này (nếu còn) cũng hết hiệu lực. */
const releaseHolds = (b: BookingDto) => {
  for (const h of bookingMock.holds) if ((h as HoldDto & { booking_id?: string }).booking_id === b.booking_id && h.status === 'HELD') h.status = 'EXPIRED';
};

const bookingId = (date: string) => `HM-${date.slice(8, 10)}${date.slice(5, 7)}-${String(bookingMock.seq++).padStart(3, '0')}`;

export const bookingApiMock: BookingApi = {
  listDoctors: async (query) => {
    const q = (query ?? '').trim().toLocaleLowerCase();
    return { items: DOCTORS.filter((d) => !q || `${d.name} ${d.specialty}`.toLocaleLowerCase().includes(q)).map(clone) };
  },
  getDoctor: async (id) => clone(doctor(id)),
  listSlots: async (doctorId, date) => {
    doctor(doctorId);
    return { items: SLOTS.map<SlotDto>((s) => ({ ...s, available: new Date(slotStartIso(date, s.slot)).getTime() > bookingMock.now() && !taken(doctorId, date, s.slot) })) };
  },
  holdSlot: async (body: HoldRequest, key) =>
    remembered(key, () => {
      const d = doctor(body.doctor_id);
      if (!body.confirmed_patient || !body.reason.trim() || body.reason.length > 500 || !SLOTS.some((s) => s.slot === body.slot) || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) throw new ApiError('VALIDATION_FAILED', 422);
      if (new Date(slotStartIso(body.date, body.slot)).getTime() <= bookingMock.now()) throw new ApiError('SLOT_IN_PAST', 422);
      if (taken(body.doctor_id, body.date, body.slot)) throw new ApiError('SLOT_UNAVAILABLE', 409);
      refresh();
      // Mỗi người chỉ giữ một chỗ tại một thời điểm: giữ chỗ mới thay giữ chỗ cũ chưa thanh toán.
      for (const h of bookingMock.holds) if (h.status === 'HELD') h.status = 'EXPIRED';
      const hold: HoldDto = {
        hold_id: `HOLD-${String(bookingMock.seq++).padStart(3, '0')}`,
        doctor_id: d.doctor_id, patient_profile_id: body.patient_profile_id, patient_name: body.patient_name, date: body.date, slot: body.slot, reason: body.reason.trim(),
        status: 'HELD', expires_at: new Date(bookingMock.now() + HOLD_MS).toISOString(),
        quote: { doctor_name: d.name, patient_name: body.patient_name, payer_name: body.payer_name, date: body.date, slot: body.slot, timezone: 'Asia/Ho_Chi_Minh', fee_vnd: d.price_vnd, total_vnd: d.price_vnd },
      };
      bookingMock.holds.unshift(hold);
      return hold;
    }),
  getHold: async (holdId) => {
    refresh();
    const h = bookingMock.holds.find((x) => x.hold_id === holdId);
    if (!h) throw new ApiError('RESOURCE_NOT_FOUND', 404);
    return clone(h);
  },
  pay: async (holdId, body, key): Promise<PayResponse> =>
    remembered(key, () => {
      refresh();
      const hold = bookingMock.holds.find((x) => x.hold_id === holdId);
      if (!hold) throw new ApiError('RESOURCE_NOT_FOUND', 404);
      // Một giữ chỗ chỉ thanh toán một lần: thanh toán lại (khóa khác) trả lại kết quả đã có, không tạo lịch thứ hai.
      const existing = bookingMock.bookings.find((b) => b.payment_ref && b.booking_id === (hold as HoldDto & { booking_id?: string }).booking_id);
      if (existing) return { payment_ref: existing.payment_ref as string, hold: clone(hold), booking: clone(existing) };
      const paymentRef = `PAY-${String(bookingMock.seq++).padStart(3, '0')}`;
      const confirmed = (body.simulated_result ?? 'confirmed') === 'confirmed' && hold.status === 'HELD'; // quá hạn giữ chỗ: đã trả nhưng chưa có lịch
      const booking: BookingDto = {
        booking_id: bookingId(hold.date), doctor_id: hold.doctor_id, doctor_name: hold.quote.doctor_name, patient_name: hold.patient_name, patient_profile_id: hold.patient_profile_id, date: hold.date, slot: hold.slot, reason: hold.reason,
        status: confirmed ? 'CONFIRMED' : 'PENDING', version: 1, payment_ref: paymentRef, refund: null, created_at: new Date(bookingMock.now()).toISOString(),
      };
      bookingMock.bookings.unshift(booking);
      if (confirmed) hold.status = 'CONVERTED';
      (hold as HoldDto & { booking_id?: string }).booking_id = booking.booking_id;
      return { payment_ref: paymentRef, hold: clone(hold), booking: clone(booking) };
    }),
  listBookings: async () => ({ items: clone(bookingMock.bookings) }),
  getBooking: async (id) => {
    const b = bookingMock.bookings.find((x) => x.booking_id === id);
    if (!b) throw new ApiError('RESOURCE_NOT_FOUND', 404);
    return clone(b);
  },
  checkBooking: async (id) => {
    const b = bookingMock.bookings.find((x) => x.booking_id === id);
    if (!b) throw new ApiError('RESOURCE_NOT_FOUND', 404);
    if (b.status === 'PENDING') {
      b.status = 'CONFIRMED';
      b.version += 1;
    }
    return clone(b);
  },
  requestRefund: async (id, key) =>
    remembered(key, () => {
      const b = bookingMock.bookings.find((x) => x.booking_id === id);
      if (!b) throw new ApiError('RESOURCE_NOT_FOUND', 404);
      // Chỉ lịch chưa được xác nhận mới yêu cầu hoàn ở bước này; lịch đã xác nhận đi theo đổi/hủy (Flow 15).
      if (b.status !== 'PENDING') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      b.status = 'CANCELLED';
      b.version += 1;
      releaseHolds(b);
      b.refund = newRefund(b);
      return clone(b);
    }),
  getPolicy: async (id): Promise<BookingPolicyDto> => {
    const b = findBooking(id);
    const confirmed = b.status === 'CONFIRMED';
    const open = confirmed && windowOpen(b);
    return {
      booking_id: b.booking_id, version: b.version, can_change: open, can_cancel: open, deadline_at: new Date(deadlineMs(b)).toISOString(), change_fee_vnd: 0,
      refund_vnd: open ? doctor(b.doctor_id).price_vnd : 0, blocked_reason: !confirmed ? 'NOT_CONFIRMED' : open ? null : 'WINDOW_CLOSED',
    };
  },
  // Đổi lịch: lịch cũ chỉ đổi khi lịch mới được chấp nhận; lỗi thì lịch cũ giữ nguyên.
  reschedule: async (id, body, key) =>
    remembered(key, () => {
      const b = findBooking(id);
      if (b.status !== 'CONFIRMED') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      if (b.version !== body.expected_version) throw new ApiError('VERSION_CONFLICT', 409);
      if (!windowOpen(b)) throw new ApiError('CHANGE_WINDOW_CLOSED', 409);
      if (!body.confirmed_patient || !body.reason.trim() || body.reason.length > 500 || !SLOTS.some((s) => s.slot === body.slot) || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) throw new ApiError('VALIDATION_FAILED', 422);
      if (body.date === b.date && body.slot === b.slot) throw new ApiError('VALIDATION_FAILED', 422);
      if (new Date(slotStartIso(body.date, body.slot)).getTime() <= bookingMock.now()) throw new ApiError('SLOT_IN_PAST', 422);
      if (taken(b.doctor_id, body.date, body.slot)) throw new ApiError('SLOT_UNAVAILABLE', 409);
      b.date = body.date;
      b.slot = body.slot;
      b.reason = body.reason.trim();
      b.version += 1;
      return clone(b);
    }),
  // Hủy lịch đã xác nhận: lịch → CANCELLED kèm yêu cầu hoàn tiền (chưa phải tiền đã về). Hủy lại một lịch đã hủy trả lại yêu cầu cũ, không tạo hoàn thứ hai.
  cancel: async (id, body, key) =>
    remembered(key, () => {
      const b = findBooking(id);
      if (b.status === 'CANCELLED' && b.refund) return clone(b);
      if (b.status !== 'CONFIRMED') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      if (b.version !== body.expected_version) throw new ApiError('VERSION_CONFLICT', 409);
      if (!windowOpen(b)) throw new ApiError('CHANGE_WINDOW_CLOSED', 409);
      b.status = 'CANCELLED';
      b.version += 1;
      releaseHolds(b);
      b.refund = newRefund(b);
      return clone(b);
    }),
  // Mô phỏng: mỗi lần kiểm tra, yêu cầu hoàn tiến một bước (đã nhận → đang xử lý → đã xác minh). Server thật tự cập nhật theo bên thanh toán.
  checkRefund: async (id) => {
    const b = findBooking(id);
    if (!b.refund) throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
    if (b.refund.status === 'REQUESTED') b.refund.status = 'PROCESSING';
    else if (b.refund.status === 'PROCESSING') b.refund.status = 'VERIFIED';
    return clone(b);
  },
};

export { defaultBookingDate };
