import './setup';
import assert from 'node:assert/strict';
import { bookingApiMock, bookingMock } from '../src/features/booking/api/bookingApiMock';
import { consultApiMock, consultMock } from '../src/features/consult/api/consultApiMock';
import { canSimulateDoctor, simulateAmendDocument, simulateInterruption, simulatePublishDocument, simulateServiceConfirmed } from '../src/features/consult/api/devTools';
import {
  buildPacketRequest, callStatusText, checksFromScope, DEFAULT_PACKET_CHECKS, deviceRows, documentFilename, documentPill, documentRows, documentText, formatElapsed, formatPublished, ownsPatientProfile,
  packetPillLabel, packetShareRows, scopeLabels, sessionRows,
} from '../src/features/consult/utils/consultMeta';
import { toConsultErrorMessage } from '../src/features/consult/utils/consultErrors';
import { useConsultDeviceStore } from '../src/features/consult/stores/deviceStore';
import { ApiError } from '../src/services/apiClient';
import type { BookingDto, HoldRequest } from '../src/features/booking/types';

// Flow 16: chuẩn bị, tham gia và tài liệu tư vấn (chạy trên mock).
const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => {
  try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); }
};
const rejects = (p: Promise<unknown>, code: string) => assert.rejects(p, (e: any) => e.code === code, code);
let k = 0; const key = () => `cs-${++k}`;
const T0 = new Date('2026-11-20T01:00:00Z').getTime();
const setup = () => { bookingMock.reset(); consultMock.reset(); bookingMock.now = () => T0; };
const req = (o: Partial<HoldRequest> = {}): HoldRequest => ({ doctor_id: 'dr_cindy', patient_profile_id: 'p1', patient_name: 'Ngọc Mai', payer_name: 'Ngọc Mai', date: '2026-11-21', slot: '09:00', reason: 'Trao đổi về chăm sóc hằng ngày.', confirmed_patient: true, ...o });
const book = async (o: Partial<HoldRequest> = {}, result: 'confirmed' | 'pending' = 'confirmed'): Promise<BookingDto> => {
  const h = await bookingApiMock.holdSlot(req(o), key());
  return (await bookingApiMock.pay(h.hold_id, { simulated_result: result }, key())).booking;
};

(async () => {
  await test('lịch lưu mã hồ sơ người được tư vấn; packet mặc định chưa chia sẻ', async () => {
    setup(); const b = await book();
    assert.equal(b.patient_profile_id, 'p1');
    const p = await consultApiMock.getPacket(b.booking_id);
    assert.deepEqual([p.shared, p.version, p.scope, p.shared_at, p.recipient_name], [false, 1, [], null, 'BS. Cindy Hoa']);
    await rejects(consultApiMock.getPacket('HM-0000-000'), 'RESOURCE_NOT_FOUND');
    assert.equal(packetPillLabel(p), 'Chưa chia sẻ');
  });

  await test('chia sẻ packet: phạm vi theo thứ tự cố định, tăng phiên bản, cùng khóa không tạo phiên bản thứ hai, chia sẻ lại thay phạm vi', async () => {
    setup(); const b = await book(); const id = b.booking_id;
    const a = await consultApiMock.sharePacket(id, { scope: ['HEALTH', 'MEDICINE'], report_ids: [], expected_version: 1 }, 'sh-1');
    const a2 = await consultApiMock.sharePacket(id, { scope: ['HEALTH', 'MEDICINE'], report_ids: [], expected_version: 1 }, 'sh-1');
    assert.deepEqual([a.shared, a.version, a.scope, a.report_ids], [true, 2, ['MEDICINE', 'HEALTH'], []]); assert.deepEqual(a, a2);
    assert.equal(a.shared_at, '2026-11-20T01:00:00.000Z');
    assert.equal((await consultApiMock.getPacket(id)).version, 2);
    assert.equal(packetPillLabel(a), 'Đã chia sẻ packet phiên bản 2');
    const c = await consultApiMock.sharePacket(id, { scope: ['REPORT'], report_ids: ['RPT-1', 'RPT-2'], expected_version: 2 }, key());
    assert.deepEqual([c.version, c.scope, c.report_ids], [3, ['REPORT'], ['RPT-1', 'RPT-2']]); // thay phạm vi cũ
    const d = await consultApiMock.sharePacket(id, { scope: ['MEDICINE', 'REPORT'], report_ids: ['RPT-1'], expected_version: 3 }, key()); assert.deepEqual(d.report_ids, ['RPT-1']);
    const e = await consultApiMock.sharePacket(id, { scope: ['MEDICINE'], report_ids: ['RPT-1'], expected_version: 4 }, key()); assert.deepEqual([e.scope, e.report_ids], [['MEDICINE'], []]); // không có báo cáo thì bỏ mã báo cáo
  });

  await test('chia sẻ packet bị từ chối: phạm vi rỗng, báo cáo thiếu mã, trùng nhóm, phiên bản lệch, lịch chưa xác nhận, lịch không có', async () => {
    setup(); const b = await book(); const id = b.booking_id;
    await rejects(consultApiMock.sharePacket(id, { scope: [], report_ids: [], expected_version: 1 }, key()), 'VALIDATION_FAILED');
    await rejects(consultApiMock.sharePacket(id, { scope: ['REPORT'], report_ids: [], expected_version: 1 }, key()), 'VALIDATION_FAILED');
    await rejects(consultApiMock.sharePacket(id, { scope: ['HEALTH', 'HEALTH'], report_ids: [], expected_version: 1 }, key()), 'VALIDATION_FAILED');
    await rejects(consultApiMock.sharePacket(id, { scope: ['HEALTH'], report_ids: [], expected_version: 9 }, key()), 'VERSION_CONFLICT');
    assert.deepEqual([(await consultApiMock.getPacket(id)).shared, (await consultApiMock.getPacket(id)).version], [false, 1]); // lỗi thì packet giữ nguyên
    await rejects(consultApiMock.sharePacket('HM-0000-000', { scope: ['HEALTH'], report_ids: [], expected_version: 1 }, key()), 'RESOURCE_NOT_FOUND');
    setup(); const pend = await book({ slot: '14:30' }, 'pending');
    await rejects(consultApiMock.sharePacket(pend.booking_id, { scope: ['HEALTH'], report_ids: [], expected_version: 1 }, key()), 'RESOURCE_STATE_CONFLICT');
  });

  await test('thu hồi packet: tăng phiên bản, xóa phạm vi; chưa chia sẻ thì từ chối; lịch bị hủy tự thu hồi; thu hồi vẫn được sau khi phiên kết thúc', async () => {
    setup(); const b = await book(); const id = b.booking_id;
    await rejects(consultApiMock.revokePacket(id, { expected_version: 1 }, key()), 'RESOURCE_STATE_CONFLICT'); // chưa chia sẻ
    await consultApiMock.sharePacket(id, { scope: ['MEDICINE', 'HEALTH'], report_ids: [], expected_version: 1 }, key());
    await rejects(consultApiMock.revokePacket(id, { expected_version: 1 }, key()), 'VERSION_CONFLICT');
    const r = await consultApiMock.revokePacket(id, { expected_version: 2 }, 'rv-1'); const r2 = await consultApiMock.revokePacket(id, { expected_version: 2 }, 'rv-1');
    assert.deepEqual([r.shared, r.version, r.scope], [false, 3, []]); assert.deepEqual(r, r2);
    assert.equal(packetPillLabel(r), 'Đã thu hồi quyền xem packet');
    // phiên kết thúc: không chia sẻ thêm, nhưng thu hồi được
    await consultApiMock.sharePacket(id, { scope: ['HEALTH'], report_ids: [], expected_version: 3 }, key());
    await consultApiMock.joinSession(id, key()); await consultApiMock.leaveSession(id, key());
    await rejects(consultApiMock.sharePacket(id, { scope: ['MEDICINE'], report_ids: [], expected_version: 4 }, key()), 'RESOURCE_STATE_CONFLICT');
    assert.equal((await consultApiMock.revokePacket(id, { expected_version: 4 }, key())).shared, false);
    // lịch bị hủy (Flow 15) thì quyền xem packet tự thu hồi
    setup(); const b2 = await book(); await consultApiMock.sharePacket(b2.booking_id, { scope: ['HEALTH'], report_ids: [], expected_version: 1 }, key());
    await bookingApiMock.cancel(b2.booking_id, { expected_version: 1 }, key());
    const after = await consultApiMock.getPacket(b2.booking_id); assert.deepEqual([after.shared, after.version, after.scope], [false, 3, []]);
    assert.equal((await consultApiMock.getPacket(b2.booking_id)).version, 3); // đọc lại không tăng thêm
  });

  await test('phiên: tham gia → gián đoạn → nối lại cùng phiên → kết thúc; kết thúc kỹ thuật chưa xác nhận dịch vụ; tham gia lại sau khi kết thúc bị từ chối', async () => {
    setup(); const b = await book(); const id = b.booking_id;
    assert.deepEqual([(await consultApiMock.getSession(id)).status, (await consultApiMock.getSession(id)).service_confirmed], ['WAITING', false]);
    await rejects(consultApiMock.reconnectSession(id), 'RESOURCE_STATE_CONFLICT'); // chưa tham gia
    await rejects(consultApiMock.leaveSession(id, key()), 'RESOURCE_STATE_CONFLICT');
    const j = await consultApiMock.joinSession(id, 'jn-1'); const j2 = await consultApiMock.joinSession(id, 'jn-1');
    assert.deepEqual([j.status, j.joined_at], ['CONNECTED', '2026-11-20T01:00:00.000Z']); assert.deepEqual(j, j2);
    simulateInterruption(id); assert.equal((await consultApiMock.getSession(id)).status, 'INTERRUPTED');
    bookingMock.now = () => T0 + 600000; // 10 phút sau
    const r = await consultApiMock.reconnectSession(id); assert.deepEqual([r.status, r.joined_at], ['CONNECTED', '2026-11-20T01:00:00.000Z']); // cùng phiên, không đặt lại giờ vào
    simulateInterruption(id); const j3 = await consultApiMock.joinSession(id, key()); assert.deepEqual([j3.status, j3.joined_at], ['CONNECTED', '2026-11-20T01:00:00.000Z']); // tham gia lại khi gián đoạn = nối lại
    const l = await consultApiMock.leaveSession(id, 'lv-1'); const l2 = await consultApiMock.leaveSession(id, key());
    assert.deepEqual([l.status, l.ended_at, l.service_confirmed], ['ENDED', '2026-11-20T01:10:00.000Z', false]); assert.deepEqual(l2.status, 'ENDED'); // rời hai lần không lỗi
    await rejects(consultApiMock.joinSession(id, key()), 'RESOURCE_STATE_CONFLICT');
    await rejects(consultApiMock.reconnectSession(id), 'RESOURCE_STATE_CONFLICT');
    setup(); const pend = await book({ slot: '14:30' }, 'pending'); await rejects(consultApiMock.joinSession(pend.booking_id, key()), 'RESOURCE_STATE_CONFLICT'); // cần lịch đã xác nhận
    await rejects(consultApiMock.getSession('HM-0000-000'), 'RESOURCE_NOT_FOUND');
  });

  await test('tài liệu: chưa công bố thì không lộ nội dung; công bố v1; hiệu chỉnh giữ phiên bản cũ; xác nhận dịch vụ tách riêng', async () => {
    setup(); const b = await book(); const id = b.booking_id;
    const n = await consultApiMock.getDocument(id); assert.deepEqual([n.status, n.version, n.title, n.body, n.published_at], ['NOT_PUBLISHED', 0, '', '', null]);
    simulateAmendDocument(id); assert.equal((await consultApiMock.getDocument(id)).status, 'NOT_PUBLISHED'); // chưa công bố thì chưa hiệu chỉnh
    simulateServiceConfirmed(id); assert.deepEqual([(await consultApiMock.getSession(id)).service_confirmed, (await consultApiMock.getDocument(id)).status], [true, 'NOT_PUBLISHED']); // xác nhận dịch vụ không tự công bố tài liệu
    bookingMock.now = () => T0 + 3600000; simulatePublishDocument(id);
    const d = await consultApiMock.getDocument(id);
    assert.deepEqual([d.status, d.version, d.title, d.previous_versions, d.author_name, d.booking_id], ['PUBLISHED', 1, 'Tóm tắt buổi tư vấn', 0, 'BS. Cindy Hoa', id]); assert.ok(d.body.length > 20);
    simulatePublishDocument(id); assert.equal((await consultApiMock.getDocument(id)).version, 1); // công bố lại không tăng phiên bản
    simulateAmendDocument(id); const d2 = await consultApiMock.getDocument(id); assert.deepEqual([d2.version, d2.previous_versions], [2, 1]); assert.match(d2.body, /Bổ sung/);
    assert.equal(documentPill(d2), 'Đã công bố · v2'); assert.equal(documentFilename(d2), 'HealMata-tai-lieu-v2.txt');
    assert.deepEqual(documentRows(d2), [['Tác giả', 'BS. Cindy Hoa'], ['Lịch', id], ['Công bố', '20/11/2026 · 09:00']]); // 02:00Z = 09:00 giờ VN
    assert.equal(formatPublished('2026-11-20T01:00:00.000Z'), '20/11/2026 · 08:00');
    const txt = documentText(d2); assert.ok(txt.startsWith('Tóm tắt buổi tư vấn\nPhiên bản 2 · BS. Cindy Hoa · Lịch ' + id)); assert.ok(txt.includes('Bổ sung'));
    assert.equal(canSimulateDoctor(), true);
  });

  await test('quy tắc phạm vi, nhãn, dòng tóm tắt, quyền chủ hồ sơ và thông báo lỗi', async () => {
    assert.deepEqual(buildPacketRequest(DEFAULT_PACKET_CHECKS, []), { scope: ['MEDICINE', 'HEALTH'], report_ids: [] });
    assert.deepEqual(buildPacketRequest({ MEDICINE: false, HEALTH: false, REPORT: true }, ['R1']), { scope: ['REPORT'], report_ids: ['R1'] });
    assert.deepEqual(buildPacketRequest({ MEDICINE: false, HEALTH: false, REPORT: true }, []), { error: 'Hãy chọn ít nhất một nhóm dữ liệu để chia sẻ.' }); // chọn báo cáo nhưng không có báo cáo sẵn sàng
    assert.deepEqual(buildPacketRequest({ MEDICINE: false, HEALTH: false, REPORT: false }, ['R1']), { error: 'Hãy chọn ít nhất một nhóm dữ liệu để chia sẻ.' });
    assert.deepEqual(checksFromScope(['HEALTH', 'REPORT']), { MEDICINE: false, HEALTH: true, REPORT: true });
    assert.equal(scopeLabels(['HEALTH', 'MEDICINE']), 'Thuốc, Sức khỏe'); assert.equal(scopeLabels([]), 'Chưa chọn');
    assert.deepEqual(packetShareRows('BS. Cindy Hoa', ['MEDICINE', 'REPORT']), [['Người nhận', 'BS. Cindy Hoa'], ['Phạm vi', 'Thuốc, Báo cáo'], ['Mục đích', 'Chuẩn bị và tư vấn theo lịch']]);
    assert.deepEqual(deviceRows(true, false, true), [['Micro', 'Sẵn sàng'], ['Camera', 'Đang tắt'], ['Mạng', 'Chưa kết nối']]);
    assert.deepEqual(deviceRows(false, true, false), [['Micro', 'Đang tắt'], ['Camera', 'Sẵn sàng'], ['Mạng', 'Kết nối ổn định']]);
    assert.equal(formatElapsed(754000), '12:34'); assert.equal(formatElapsed(-5), '00:00');
    const s = { booking_id: 'x', status: 'CONNECTED' as const, joined_at: '2026-11-20T01:00:00.000Z', ended_at: null, service_confirmed: false };
    assert.equal(callStatusText(s, T0 + 75000), 'Đã kết nối · 01:15'); assert.match(callStatusText({ ...s, status: 'INTERRUPTED' }, T0), /gián đoạn · đang chờ nối lại/);
    const pub = { booking_id: 'x', status: 'PUBLISHED' as const, version: 1, title: 't', body: 'b', author_name: 'a', published_at: null, previous_versions: 0 };
    assert.deepEqual(sessionRows({ ...s, status: 'ENDED' }, { ...pub, status: 'NOT_PUBLISHED' }), [['Kết nối', 'Đã kết thúc'], ['Dịch vụ', 'Đang chờ xác nhận'], ['Tài liệu', 'Chưa công bố']]);
    assert.deepEqual(sessionRows({ ...s, status: 'ENDED', service_confirmed: true }, pub), [['Kết nối', 'Đã kết thúc'], ['Dịch vụ', 'Đã xác nhận hoàn tất'], ['Tài liệu', 'Đã công bố']]);
    assert.equal(ownsPatientProfile([{ profileId: 'p1' }], 'p1'), true); assert.equal(ownsPatientProfile([{ profileId: 'p1', access: { grantId: 'g' } }], 'p1'), false); // hồ sơ được chia sẻ cho mình không phải hồ sơ của mình
    assert.equal(ownsPatientProfile([{ profileId: 'p1' }], 'p9'), false); assert.equal(ownsPatientProfile([], undefined), true);
    assert.match(toConsultErrorMessage(new ApiError('VERSION_CONFLICT', 409)), /cập nhật ở nơi khác/); assert.match(toConsultErrorMessage(new ApiError('VALIDATION_FAILED', 422)), /ít nhất một nhóm/);
    assert.match(toConsultErrorMessage(new ApiError('ACCESS_DENIED', 403)), /chủ hồ sơ/); assert.match(toConsultErrorMessage(new ApiError('SLOT_UNAVAILABLE', 409)), /khung giờ/i);
    assert.match(toConsultErrorMessage(new ApiError('NETWORK_ERROR'), true), /Chưa rõ/);
    const st = useConsultDeviceStore.getState(); st.toggleMic(); st.toggleCamera(); assert.deepEqual([useConsultDeviceStore.getState().mic, useConsultDeviceStore.getState().camera], [false, false]); useConsultDeviceStore.getState().reset(); assert.equal(useConsultDeviceStore.getState().mic, true);
  });
  console.log(out.join('\n'));
})();
