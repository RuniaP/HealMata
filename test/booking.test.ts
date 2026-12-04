import './setup';
import assert from 'node:assert/strict';
import { bookingApiMock, bookingMock } from '../src/features/booking/api/bookingApiMock';
import { HOLD_MS, SLOTS, bookingRows, defaultBookingDate, doctorInitials, holdRemaining, matchesDoctor, quoteRows, slotStartIso, validateSlotForm } from '../src/features/booking/utils/bookingMeta';
import type { HoldRequest } from '../src/features/booking/types';

const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => {
  try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); }
};
const rejects = (p: Promise<unknown>, code: string) => assert.rejects(p, (e: any) => e.code === code, code);
let k = 0; const key = () => `bk-${++k}`;
const T0 = new Date('2026-11-20T01:00:00Z').getTime(); // 08:00 giờ VN 20/11/2026
const req = (o: Partial<HoldRequest> = {}): HoldRequest => ({ doctor_id: 'dr_cindy', patient_profile_id: 'p1', patient_name: 'Ngọc Mai', payer_name: 'Ngọc Mai', date: '2026-11-21', slot: '09:00', reason: 'Trao đổi về chăm sóc hằng ngày.', confirmed_patient: true, ...o });
const setup = () => { bookingMock.reset(); bookingMock.now = () => T0; };

(async () => {
  await test('tìm bác sĩ: theo tên hoặc chuyên khoa, không phân biệt hoa thường; không có kết quả thì trả rỗng (không tự chọn thay)', async () => {
    setup();
    assert.equal((await bookingApiMock.listDoctors()).items.length, 3);
    assert.deepEqual((await bookingApiMock.listDoctors('CINDY')).items.map((d) => d.doctor_id), ['dr_cindy']);
    assert.deepEqual((await bookingApiMock.listDoctors('gia đình')).items.map((d) => d.doctor_id), ['dr_chris']);
    assert.deepEqual((await bookingApiMock.listDoctors('nhi khoa')).items, []);
    assert.ok(matchesDoctor({ name: 'BS. Laura Kim', specialty: 'Chăm sóc ban đầu' }, ' ban đầu ')); assert.ok(!matchesDoctor({ name: 'A', specialty: 'B' }, 'xyz')); assert.equal(doctorInitials('BS. Cindy Hoa'), 'CH');
    await rejects(bookingApiMock.getDoctor('dr_khong_co'), 'RESOURCE_NOT_FOUND');
  });

  await test('biểu mẫu chọn giờ: phải xác nhận đúng người, ngày hợp lệ và chưa qua, có lý do', async () => {
    const now = new Date(T0); const ok = { patientProfileId: 'p1', date: '2026-11-21', slot: '09:00', reason: 'Trao đổi', confirmed: true };
    assert.equal(validateSlotForm(ok, now), null);
    assert.equal(validateSlotForm({ ...ok, confirmed: false }, now)!.consent, 'Hãy xác nhận đúng người được tư vấn.');
    assert.equal(validateSlotForm({ ...ok, patientProfileId: '' }, now)!.patient, 'Chọn người được tư vấn');
    assert.match(validateSlotForm({ ...ok, date: '21/11/2026' }, now)!.date!, /không hợp lệ/);
    const afternoon = new Date('2026-11-20T08:00:00Z'); // 15:00 giờ VN
    assert.match(validateSlotForm({ ...ok, date: '2026-11-20', slot: '09:00' }, afternoon)!.date!, /đã qua/); // 09:00 hôm nay đã qua
    assert.equal(validateSlotForm({ ...ok, date: '2026-11-20', slot: '16:00' }, afternoon), null); // 16:00 hôm nay còn
    assert.equal(validateSlotForm({ ...ok, reason: ' ' }, now)!.reason, 'Vui lòng nhập lý do tư vấn'); assert.equal(validateSlotForm({ ...ok, reason: 'x'.repeat(501) }, now)!.reason, 'Lý do quá dài');
    assert.equal(validateSlotForm({ ...ok, slot: '10:00' }, now)!.slot, 'Chọn một khung giờ');
    assert.equal(defaultBookingDate(now), '2026-11-21'); assert.equal(slotStartIso('2026-11-21', '14:30'), '2026-11-21T14:30:00+07:00');
  });

  await test('giữ chỗ 5 phút: báo giá, một chỗ mỗi lần, khung giờ đã có người giữ thì không còn, hết hạn thì nhả chỗ, cùng khóa không tạo hai giữ chỗ', async () => {
    setup();
    const slots0 = (await bookingApiMock.listSlots('dr_cindy', '2026-11-21')).items; assert.deepEqual(slots0.map((s) => [s.slot, s.available]), [['09:00', true], ['14:30', true], ['16:00', true]]);
    assert.deepEqual((await bookingApiMock.listSlots('dr_laura', '2026-11-21')).items.map((s) => s.available), [false, true, true]); // 09:00 của BS. Laura luôn kín (để thử nhánh hết chỗ)
    assert.deepEqual((await bookingApiMock.listSlots('dr_cindy', '2026-11-20')).items.map((x) => x.available), [true, true, true]); // lúc 08:00 cả ba khung hôm nay còn
    bookingMock.now = () => new Date('2026-11-20T08:00:00Z').getTime(); assert.deepEqual((await bookingApiMock.listSlots('dr_cindy', '2026-11-20')).items.map((x) => x.available), [false, false, true]); // 15:00: khung đã qua không đặt được
    bookingMock.now = () => T0;
    await rejects(bookingApiMock.holdSlot(req({ confirmed_patient: false }), key()), 'VALIDATION_FAILED');
    await rejects(bookingApiMock.holdSlot(req({ reason: ' ' }), key()), 'VALIDATION_FAILED');
    await rejects(bookingApiMock.holdSlot(req({ slot: '10:00' }), key()), 'VALIDATION_FAILED');
    await rejects(bookingApiMock.holdSlot(req({ doctor_id: 'dr_khong_co' }), key()), 'RESOURCE_NOT_FOUND');
    await rejects(bookingApiMock.holdSlot(req({ date: '2026-11-19' }), key()), 'SLOT_IN_PAST');
    await rejects(bookingApiMock.holdSlot(req({ doctor_id: 'dr_laura' }), key()), 'SLOT_UNAVAILABLE');
    const a = await bookingApiMock.holdSlot(req(), 'h-1'); const a2 = await bookingApiMock.holdSlot(req(), 'h-1');
    assert.deepEqual([a.status, a.hold_id, a2.hold_id], ['HELD', a.hold_id, a.hold_id]); assert.equal(new Date(a.expires_at).getTime(), T0 + HOLD_MS);
    assert.deepEqual([a.quote.doctor_name, a.quote.patient_name, a.quote.total_vnd, a.quote.timezone], ['BS. Cindy Hoa', 'Ngọc Mai', 240000, 'Asia/Ho_Chi_Minh']);
    assert.deepEqual(quoteRows(a.quote).map((r) => r[1]), ['BS. Cindy Hoa', 'Ngọc Mai', 'Ngọc Mai', '2026-11-21 · 09:00', 'Việt Nam · UTC+7', '240.000 đ', '240.000 đ']);
    assert.equal((await bookingApiMock.listSlots('dr_cindy', '2026-11-21')).items[0].available, false); // đang có người giữ
    // người khác không giữ được cùng khung giờ; giữ khung giờ khác thì chỗ cũ được nhả
    await rejects(bookingApiMock.holdSlot(req({ patient_profile_id: 'p9' }), key()), 'SLOT_UNAVAILABLE');
    const b = await bookingApiMock.holdSlot(req({ slot: '14:30' }), key()); assert.equal((await bookingApiMock.getHold(a.hold_id)).status, 'EXPIRED'); assert.equal((await bookingApiMock.listSlots('dr_cindy', '2026-11-21')).items[0].available, true);
    // hết hạn sau 5 phút
    bookingMock.now = () => T0 + HOLD_MS + 1000; assert.equal((await bookingApiMock.getHold(b.hold_id)).status, 'EXPIRED'); assert.equal((await bookingApiMock.listSlots('dr_cindy', '2026-11-21')).items[1].available, true);
    assert.equal(holdRemaining(b.expires_at, T0 + 60000), '4:00'); assert.equal(holdRemaining(b.expires_at, T0 + HOLD_MS - 1500), '0:02'); assert.equal(holdRemaining(b.expires_at, T0 + HOLD_MS), null);
  });

  await test('thanh toán: thành công thì có lịch, thanh toán lại không tạo lịch thứ hai; trả tiền sau khi quá hạn giữ chỗ thì chưa có lịch', async () => {
    setup();
    const hold = await bookingApiMock.holdSlot(req(), key());
    const r1 = await bookingApiMock.pay(hold.hold_id, { simulated_result: 'confirmed' }, 'p-1'); const r1b = await bookingApiMock.pay(hold.hold_id, { simulated_result: 'confirmed' }, 'p-1');
    assert.deepEqual([r1.booking.status, r1.hold.status, r1.booking.version, r1.booking.refund], ['CONFIRMED', 'CONVERTED', 1, null]); assert.deepEqual(r1, r1b);
    assert.match(r1.payment_ref, /^PAY-/); assert.match(r1.booking.booking_id, /^HM-2111-/); assert.equal(r1.booking.payment_ref, r1.payment_ref);
    const r1c = await bookingApiMock.pay(hold.hold_id, { simulated_result: 'confirmed' }, key()); assert.equal(r1c.booking.booking_id, r1.booking.booking_id); assert.equal((await bookingApiMock.listBookings()).items.length, 1); // khóa khác, cùng giữ chỗ: không tạo lịch thứ hai
    assert.deepEqual(bookingRows(r1.booking), [['Mã lịch', r1.booking.booking_id], ['Người được tư vấn', 'Ngọc Mai'], ['Bác sĩ', 'BS. Cindy Hoa'], ['Ngày', '21/11/2026'], ['Khung giờ', '09:00 · UTC+7'], ['Trạng thái', 'Đã xác nhận']]);
    assert.equal((await bookingApiMock.listSlots('dr_cindy', '2026-11-21')).items[0].available, false); // chỗ đã có lịch
    await rejects(bookingApiMock.holdSlot(req({ patient_profile_id: 'p9' }), key()), 'SLOT_UNAVAILABLE');
    // trả tiền nhưng giữ chỗ đã hết hạn: đã nhận tiền, chưa có lịch
    const h2 = await bookingApiMock.holdSlot(req({ slot: '14:30' }), key()); bookingMock.now = () => T0 + HOLD_MS + 5000;
    const r2 = await bookingApiMock.pay(h2.hold_id, { simulated_result: 'confirmed' }, key()); assert.deepEqual([r2.booking.status, r2.hold.status], ['PENDING', 'EXPIRED']); assert.ok(r2.payment_ref);
    await rejects(bookingApiMock.pay('HOLD-999', {}, key()), 'RESOURCE_NOT_FOUND');
  });

  await test('đã trả chưa tạo được lịch: kiểm tra kết quả hoặc yêu cầu hoàn; lịch đã xác nhận không yêu cầu hoàn ở bước này', async () => {
    setup();
    const h = await bookingApiMock.holdSlot(req(), key());
    const paid = await bookingApiMock.pay(h.hold_id, { simulated_result: 'pending' }, key()); assert.deepEqual([paid.booking.status, paid.hold.status], ['PENDING', 'HELD']);
    assert.equal((await bookingApiMock.getBooking(paid.booking.booking_id)).status, 'PENDING');
    const checked = await bookingApiMock.checkBooking(paid.booking.booking_id); assert.deepEqual([checked.status, checked.version], ['CONFIRMED', 2]); assert.equal((await bookingApiMock.checkBooking(paid.booking.booking_id)).version, 2); // kiểm tra lại không đổi
    await rejects(bookingApiMock.requestRefund(paid.booking.booking_id, key()), 'RESOURCE_STATE_CONFLICT'); // đã xác nhận: theo đổi, hủy
    const h2 = await bookingApiMock.holdSlot(req({ slot: '16:00' }), key()); const p2 = await bookingApiMock.pay(h2.hold_id, { simulated_result: 'pending' }, key());
    const refunded = await bookingApiMock.requestRefund(p2.booking.booking_id, 'rf-1'); const refunded2 = await bookingApiMock.requestRefund(p2.booking.booking_id, 'rf-1');
    assert.deepEqual([refunded.status, refunded.refund?.status, refunded.refund?.amount_vnd], ['CANCELLED', 'REQUESTED', 240000]); assert.deepEqual(refunded, refunded2); assert.match(refunded.refund!.reference, /^REF-/);
    assert.equal((await bookingApiMock.listSlots('dr_cindy', '2026-11-21')).items[2].available, true); // lịch đã hủy nhả chỗ
    await rejects(bookingApiMock.getBooking('HM-0000-000'), 'RESOURCE_NOT_FOUND'); await rejects(bookingApiMock.checkBooking('HM-0000-000'), 'RESOURCE_NOT_FOUND');
  });
  console.log(out.join('\n'));
})();
