import './setup';
import assert from 'node:assert/strict';
import { bookingApiMock, bookingMock } from '../src/features/booking/api/bookingApiMock';
import { CANCEL_NOTE, REFUND_NOTE, REFUND_STATUS_LABEL, formatBookingDate, formatDeadline, policyRows, refundRows, validateChangeForm } from '../src/features/booking/utils/bookingMeta';
import { toBookingErrorMessage } from '../src/features/booking/utils/bookingErrors';
import { ApiError } from '../src/services/apiClient';
import type { BookingDto, HoldRequest } from '../src/features/booking/types';

// Flow 15: đổi, hủy lịch và hoàn tiền (chạy trên mock).
const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => {
  try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); }
};
const rejects = (p: Promise<unknown>, code: string) => assert.rejects(p, (e: any) => e.code === code, code);
let k = 0; const key = () => `bc-${++k}`;
const T0 = new Date('2026-11-20T01:00:00Z').getTime(); // 08:00 giờ VN 20/11/2026
const req = (o: Partial<HoldRequest> = {}): HoldRequest => ({ doctor_id: 'dr_cindy', patient_profile_id: 'p1', patient_name: 'Ngọc Mai', payer_name: 'Ngọc Mai', date: '2026-11-21', slot: '09:00', reason: 'Trao đổi về chăm sóc hằng ngày.', confirmed_patient: true, ...o });
const setup = () => { bookingMock.reset(); bookingMock.now = () => T0; };
const book = async (o: Partial<HoldRequest> = {}, result: 'confirmed' | 'pending' = 'confirmed'): Promise<BookingDto> => {
  const h = await bookingApiMock.holdSlot(req(o), key());
  return (await bookingApiMock.pay(h.hold_id, { simulated_result: result }, key())).booking;
};
const change = (o: Partial<{ date: string; slot: string; reason: string; confirmed_patient: boolean; expected_version: number }> = {}) => ({ date: '2026-11-21', slot: '14:30', reason: 'Đổi sang buổi chiều.', confirmed_patient: true, expected_version: 1, ...o });

(async () => {
  await test('điều kiện: lịch đã xác nhận còn trên 2 giờ thì đổi, hủy được; hạn là 2 giờ trước lịch hẹn; hủy dự kiến hoàn đủ phí', async () => {
    setup();
    const b = await book();
    const p = await bookingApiMock.getPolicy(b.booking_id);
    assert.deepEqual([p.can_change, p.can_cancel, p.change_fee_vnd, p.refund_vnd, p.blocked_reason, p.version], [true, true, 0, 240000, null, 1]);
    assert.equal(p.deadline_at, '2026-11-21T00:00:00.000Z'); // 07:00 giờ VN, 2 giờ trước 09:00
    assert.equal(formatDeadline(p.deadline_at), '07:00 21/11/2026');
    assert.deepEqual(policyRows(p), [['Đổi giờ', 'Không thêm phí theo chính sách mẫu'], ['Hủy lịch', 'Dự kiến hoàn 240.000 đ'], ['Tiền về tài khoản', 'Theo kết quả xác minh hoàn tiền']]);
    // đúng mốc 2 giờ trở đi thì đóng
    bookingMock.now = () => new Date('2026-11-21T00:00:00Z').getTime();
    const closed = await bookingApiMock.getPolicy(b.booking_id);
    assert.deepEqual([closed.can_change, closed.can_cancel, closed.refund_vnd, closed.blocked_reason], [false, false, 0, 'WINDOW_CLOSED']);
    assert.deepEqual(policyRows(closed).slice(0, 2), [['Đổi giờ', 'Không đổi được ở bước này'], ['Hủy lịch', 'Không hủy được ở bước này']]);
    bookingMock.now = () => new Date('2026-11-20T23:59:00Z').getTime(); // còn 1 phút trước hạn
    assert.equal((await bookingApiMock.getPolicy(b.booking_id)).can_change, true);
    // lịch chưa xác nhận không đổi, hủy ở đây
    setup(); const pend = await book({ slot: '14:30' }, 'pending');
    assert.deepEqual([(await bookingApiMock.getPolicy(pend.booking_id)).can_cancel, (await bookingApiMock.getPolicy(pend.booking_id)).blocked_reason], [false, 'NOT_CONFIRMED']);
    await rejects(bookingApiMock.getPolicy('HM-0000-000'), 'RESOURCE_NOT_FOUND');
  });

  await test('đổi lịch: lịch mới được nhận thì lịch cũ nhả chỗ, tăng phiên bản; chọn chưa làm mất lịch cũ; cùng khóa không đổi hai lần', async () => {
    setup();
    const b = await book();
    // chọn lịch mới (chỉ xem): lịch cũ còn nguyên
    assert.equal((await bookingApiMock.getBooking(b.booking_id)).slot, '09:00');
    const r = await bookingApiMock.reschedule(b.booking_id, change(), 'rs-1'); const r2 = await bookingApiMock.reschedule(b.booking_id, change(), 'rs-1');
    assert.deepEqual([r.slot, r.date, r.version, r.status, r.reason, r.payment_ref], ['14:30', '2026-11-21', 2, 'CONFIRMED', 'Đổi sang buổi chiều.', b.payment_ref]);
    assert.deepEqual(r, r2); assert.equal((await bookingApiMock.getBooking(b.booking_id)).version, 2); // gửi lại cùng khóa: không đổi lần hai
    const slots = (await bookingApiMock.listSlots('dr_cindy', '2026-11-21')).items; assert.deepEqual(slots.map((s) => s.available), [true, false, true]); // 09:00 nhả, 14:30 bị chiếm
    assert.equal((await bookingApiMock.listBookings()).items.length, 1); // vẫn một lịch
    // đổi sang ngày khác
    const r3 = await bookingApiMock.reschedule(b.booking_id, change({ date: '2026-11-22', slot: '16:00', expected_version: 2 }), key()); assert.deepEqual([r3.date, r3.slot, r3.version], ['2026-11-22', '16:00', 3]);
  });

  await test('đổi lịch bị từ chối thì lịch cũ giữ nguyên: khung giờ đã có người, trùng lịch hiện tại, đã qua, thiếu xác nhận, lý do, phiên bản lệch, quá hạn, không phải lịch đã xác nhận', async () => {
    setup();
    const b = await book(); await book({ slot: '14:30', patient_profile_id: 'p2' });
    const same = async () => (await bookingApiMock.getBooking(b.booking_id));
    await rejects(bookingApiMock.reschedule(b.booking_id, change({ slot: '14:30' }), key()), 'SLOT_UNAVAILABLE'); // 14:30 đã có lịch khác
    assert.deepEqual([(await same()).slot, (await same()).version], ['09:00', 1]);
    await rejects(bookingApiMock.reschedule(b.booking_id, change({ slot: '09:00' }), key()), 'VALIDATION_FAILED'); // trùng lịch hiện tại
    await rejects(bookingApiMock.reschedule(b.booking_id, change({ slot: '16:00', confirmed_patient: false }), key()), 'VALIDATION_FAILED');
    await rejects(bookingApiMock.reschedule(b.booking_id, change({ slot: '16:00', reason: ' ' }), key()), 'VALIDATION_FAILED');
    await rejects(bookingApiMock.reschedule(b.booking_id, change({ slot: '10:00' }), key()), 'VALIDATION_FAILED');
    await rejects(bookingApiMock.reschedule(b.booking_id, change({ date: '2026-11-19', slot: '16:00' }), key()), 'SLOT_IN_PAST');
    await rejects(bookingApiMock.reschedule(b.booking_id, change({ slot: '16:00', expected_version: 7 }), key()), 'VERSION_CONFLICT');
    await rejects(bookingApiMock.reschedule('HM-0000-000', change(), key()), 'RESOURCE_NOT_FOUND');
    assert.deepEqual([(await same()).slot, (await same()).version], ['09:00', 1]);
    bookingMock.now = () => new Date('2026-11-21T00:30:00Z').getTime(); // 07:30: còn 1,5 giờ
    await rejects(bookingApiMock.reschedule(b.booking_id, change({ slot: '16:00' }), key()), 'CHANGE_WINDOW_CLOSED');
    setup(); const pend = await book({ slot: '16:00' }, 'pending');
    await rejects(bookingApiMock.reschedule(pend.booking_id, change({ slot: '14:30' }), key()), 'RESOURCE_STATE_CONFLICT');
  });

  await test('hủy lịch: lịch → Đã hủy kèm yêu cầu hoàn (chưa phải đã hoàn), nhả chỗ; cùng khóa hoặc hủy lại không tạo yêu cầu hoàn thứ hai', async () => {
    setup();
    const b = await book();
    const c = await bookingApiMock.cancel(b.booking_id, { expected_version: 1 }, 'cx-1'); const c2 = await bookingApiMock.cancel(b.booking_id, { expected_version: 1 }, 'cx-1');
    assert.deepEqual([c.status, c.version, c.refund?.status, c.refund?.amount_vnd], ['CANCELLED', 2, 'REQUESTED', 240000]); assert.match(c.refund!.reference, /^REF-/); assert.deepEqual(c, c2);
    const again = await bookingApiMock.cancel(b.booking_id, { expected_version: 1 }, key()); // khóa khác, phiên bản cũ: trả lại yêu cầu đã có
    assert.equal(again.refund?.reference, c.refund?.reference); assert.equal(again.version, 2);
    assert.equal((await bookingApiMock.listSlots('dr_cindy', '2026-11-21')).items[0].available, true); // đã hủy nhả chỗ
    await rejects(bookingApiMock.reschedule(b.booking_id, change({ expected_version: 2 }), key()), 'RESOURCE_STATE_CONFLICT'); // lịch đã hủy không đổi được
    assert.deepEqual(refundRows(c, c.refund!), [['Tham chiếu', c.refund!.reference], ['Số tiền', '240.000 đ'], ['Nguồn tiền', 'Kênh thanh toán ban đầu'], ['Lịch', 'Đã hủy']]);
    // hủy bị từ chối: lịch cũ giữ nguyên
    setup(); const b2 = await book();
    await rejects(bookingApiMock.cancel(b2.booking_id, { expected_version: 5 }, key()), 'VERSION_CONFLICT');
    assert.equal((await bookingApiMock.getBooking(b2.booking_id)).status, 'CONFIRMED');
    bookingMock.now = () => new Date('2026-11-21T00:30:00Z').getTime();
    await rejects(bookingApiMock.cancel(b2.booking_id, { expected_version: 1 }, key()), 'CHANGE_WINDOW_CLOSED');
    assert.equal((await bookingApiMock.getBooking(b2.booking_id)).refund, null);
    setup(); const pend = await book({ slot: '16:00' }, 'pending');
    await rejects(bookingApiMock.cancel(pend.booking_id, { expected_version: 1 }, key()), 'RESOURCE_STATE_CONFLICT'); // lịch chưa xác nhận đi theo yêu cầu hoàn của Flow 14
    await rejects(bookingApiMock.cancel('HM-0000-000', { expected_version: 1 }, key()), 'RESOURCE_NOT_FOUND');
  });

  await test('theo dõi hoàn tiền: đã nhận → đang xử lý → đã xác minh, dừng ở đã xác minh; không có yêu cầu thì từ chối; áp dụng cả hoàn của lịch chưa xác nhận', async () => {
    setup();
    const b = await book(); await bookingApiMock.cancel(b.booking_id, { expected_version: 1 }, key());
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) seen.push((await bookingApiMock.checkRefund(b.booking_id)).refund!.status);
    assert.deepEqual(seen, ['PROCESSING', 'VERIFIED', 'VERIFIED', 'VERIFIED']);
    assert.equal((await bookingApiMock.getBooking(b.booking_id)).refund?.status, 'VERIFIED'); // đọc lại không làm đổi trạng thái
    assert.deepEqual(Object.values(REFUND_STATUS_LABEL), ['Đã nhận yêu cầu', 'Đang xử lý', 'Đã xác minh hoàn tiền']);
    setup(); const ok = await book({ slot: '14:30' }); await rejects(bookingApiMock.checkRefund(ok.booking_id), 'RESOURCE_STATE_CONFLICT'); // chưa hủy: chưa có yêu cầu hoàn
    await rejects(bookingApiMock.checkRefund('HM-0000-000'), 'RESOURCE_NOT_FOUND');
    const pend = await book({ slot: '16:00' }, 'pending'); const rf = await bookingApiMock.requestRefund(pend.booking_id, key());
    assert.equal(rf.refund?.status, 'REQUESTED'); assert.equal((await bookingApiMock.checkRefund(pend.booking_id)).refund?.status, 'PROCESSING');
  });

  await test('biểu mẫu đổi lịch, lời nhắn và thông báo lỗi', async () => {
    const now = new Date(T0); const cur = { date: '2026-11-21', slot: '09:00' };
    const ok = { date: '2026-11-21', slot: '14:30', reason: 'Đổi giờ', confirmed: true };
    assert.equal(validateChangeForm(ok, cur, now), null);
    assert.equal(validateChangeForm({ ...ok, slot: '09:00' }, cur, now)!.slot, 'Chọn khung giờ khác lịch hiện tại');
    assert.equal(validateChangeForm({ ...ok, date: '2026-11-22', slot: '09:00' }, cur, now), null); // cùng giờ nhưng khác ngày là lịch khác
    assert.equal(validateChangeForm({ ...ok, confirmed: false }, cur, now)!.consent, 'Hãy xác nhận đúng người được tư vấn.');
    assert.equal(validateChangeForm({ ...ok, reason: ' ' }, cur, now)!.reason, 'Vui lòng nhập lý do tư vấn');
    assert.match(validateChangeForm({ ...ok, date: '21/11' }, cur, now)!.date!, /không hợp lệ/);
    assert.match(validateChangeForm({ ...ok, date: '2026-11-19' }, cur, now)!.date!, /đã qua/);
    assert.equal(formatBookingDate('2026-11-21'), '21/11/2026');
    assert.match(CANCEL_NOTE, /chưa có nghĩa tiền đã về/); assert.match(REFUND_NOTE, /chưa có nghĩa là tiền đã về/);
    assert.match(toBookingErrorMessage(new ApiError('CHANGE_WINDOW_CLOSED', 409)), /quá thời hạn/); assert.match(toBookingErrorMessage(new ApiError('VERSION_CONFLICT', 409)), /cập nhật ở nơi khác/);
    assert.match(toBookingErrorMessage(new ApiError('SLOT_UNAVAILABLE', 409), true), /khung giờ khác/);
    assert.match(toBookingErrorMessage(new ApiError('NETWORK_ERROR'), true), /Chưa rõ/); // lỗi mạng khi ghi: gửi lại cùng khóa
  });
  console.log(out.join('\n'));
})();
