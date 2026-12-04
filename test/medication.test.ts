import './setup';
import assert from 'node:assert/strict';
import { medicationApi } from '../src/features/medication/api/medicationApi';
import { medicationApiMock } from '../src/features/medication/api/medicationApiMock';
import { occurrenceId, parseOccurrenceId } from '../src/features/medication/api/mockDb';
import { todayApiMock } from '../src/features/home/api/todayApi';
import { isStaleScheduleError, toMedicationErrorMessage, toScheduleErrorMessage } from '../src/features/medication/utils/medicationErrors';
import * as V from '../src/features/medication/utils/medicationValidators';
import * as M from '../src/features/medication/utils/medicationMapper';
import * as A from '../src/features/medication/utils/doseAmendment';
import { ApiError } from '../src/services/apiClient';
import { tokenStorageService as t } from '../src/features/auth/services/tokenStorageService';
import { todayDateString } from '../src/utils/dateTime';

const P = 'pr_test_mai';
const api = medicationApiMock;
const today = todayDateString();
const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => { try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); } };
const fail = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e as ApiError; } throw new Error('không ném lỗi'); };
const body = (name: string, over: any = {}) => ({ medication_name: name, instructions: 'Sau ăn', timezone: 'Asia/Ho_Chi_Minh', recurrence: { type: 'DAILY' as const, local_times: ['20:00'], start_date: today, end_date: null }, ...over });

(async () => {
  await test('danh sách có lịch mẫu Thuốc A', async () => {
    const r = await api.listSchedules(P); assert.equal(r.items.length, 1); assert.equal(r.items[0].medication_name, 'Thuốc A'); assert.equal(r.items[0].status, 'ACTIVE');
    assert.equal((await api.listSchedules('pr_other')).items.length, 0);
  });
  await test('tạo lịch: hiện trong danh sách và trong Hôm nay; Idempotency-Key không tạo trùng', async () => {
    const key = 'key-create-1';
    const a = await api.createSchedule(P, body('Vitamin D'), key); const b = await api.createSchedule(P, body('Vitamin D'), key);
    assert.equal(a.schedule_id, b.schedule_id); assert.equal((await api.listSchedules(P)).items.filter((s) => s.medication_name === 'Vitamin D').length, 1);
    const day = await todayApiMock.getToday(P, today); const o = day.occurrences.find((x) => x.medication_name === 'Vitamin D');
    assert.ok(o); assert.equal(o!.report_status, 'NOT_REPORTED'); assert.equal(o!.scheduled_at, `${today}T13:00:00Z`); // 20:00 giờ Việt Nam
  });
  await test('lặp hằng tuần và một lần xuất hiện đúng ngày', async () => {
    const dow = new Date(`${today}T12:00:00Z`).getUTCDay(); const other = (dow + 1) % 7;
    const w1 = await api.createSchedule(P, body('Tuần-đúng', { recurrence: { type: 'WEEKLY', local_times: ['07:30'], start_date: today, weekdays: [dow] } }), 'k-w1');
    const w2 = await api.createSchedule(P, body('Tuần-sai', { recurrence: { type: 'WEEKLY', local_times: ['07:30'], start_date: today, weekdays: [other] } }), 'k-w2');
    const o = await api.createSchedule(P, body('Một-lần', { recurrence: { type: 'ONCE', local_times: ['06:00'], start_date: today } }), 'k-o1');
    const names = (await todayApiMock.getToday(P, today)).occurrences.map((x) => x.medication_name);
    assert.ok(names.includes('Tuần-đúng') && !names.includes('Tuần-sai') && names.includes('Một-lần')); void w1; void w2; void o;
  });
  await test('sửa lịch: tăng version, sai version → VERSION_CONFLICT', async () => {
    const s = (await api.listSchedules(P)).items.find((x) => x.medication_name === 'Vitamin D')!;
    const r = await api.updateSchedule(P, s.schedule_id, { ...body('Vitamin D3'), expected_version: s.version }, 'k-upd-1');
    assert.equal(r.version, s.version + 1); assert.equal((await api.getSchedule(P, s.schedule_id)).medication_name, 'Vitamin D3');
    const e = await fail(api.updateSchedule(P, s.schedule_id, { ...body('X'), expected_version: s.version }, 'k-upd-2')); assert.equal(e.code, 'VERSION_CONFLICT'); assert.equal(e.httpStatus, 409);
  });
  await test('ghi nhận Đã uống: CONFIRMED, Hôm nay cập nhật, không ghi trùng, sai version bị chặn', async () => {
    const occ = (await todayApiMock.getToday(P, today)).occurrences.find((x) => x.medication_name === 'Thuốc A')!;
    const d0 = await api.getDoseOccurrence(P, occ.occurrence_id); assert.equal(d0.status, 'NOT_REPORTED'); assert.deepEqual(d0.allowed_actions, ['CONFIRM_TAKEN']);
    const req = { type: 'CONFIRM_TAKEN' as const, expected_version: d0.version, reported_taken_at: new Date().toISOString() };
    const r1 = await api.reportDoseEvent(P, occ.occurrence_id, req, 'k-evt-1'); const r2 = await api.reportDoseEvent(P, occ.occurrence_id, req, 'k-evt-1'); // gửi lại cùng khóa
    assert.equal(r1.status, 'CONFIRMED'); assert.deepEqual(r1, r2);
    const d1 = await api.getDoseOccurrence(P, occ.occurrence_id); assert.equal(d1.status, 'CONFIRMED'); assert.equal(d1.events.length, 1); assert.deepEqual(d1.allowed_actions, ['AMEND_TAKEN', 'RETRACT_CONFIRMATION']);
    assert.equal((await todayApiMock.getToday(P, today)).occurrences.find((x) => x.medication_name === 'Thuốc A')!.report_status, 'CONFIRMED');
    assert.equal((await fail(api.reportDoseEvent(P, occ.occurrence_id, req, 'k-evt-2'))).code, 'VERSION_CONFLICT');
    assert.equal((await fail(api.reportDoseEvent(P, occ.occurrence_id, { ...req, expected_version: d1.version }, 'k-evt-3'))).code, 'RESOURCE_STATE_CONFLICT');
  });
  await test('lịch sử gồm lần đã ghi nhận và sự kiện', async () => {
    const h = await api.getDoseHistory(P, today, today); const a = h.items.find((i) => i.medication_name === 'Thuốc A')!;
    assert.equal(a.status, 'CONFIRMED'); assert.equal(a.events[0].type, 'CONFIRM_TAKEN'); assert.equal(a.events[0].actor_name, 'Bạn');
  });
  await test('Hiệu chỉnh (Flow 03): sửa giờ, bỏ xác nhận nhầm, ghi nhận lại — mỗi lần là một sự kiện mới, bản gốc giữ nguyên', async () => {
    const occ = (await todayApiMock.getToday(P, today)).occurrences.find((x) => x.medication_name === 'Thuốc A')!;
    const at = (hhmm: string) => `${today}T${hhmm}:00+07:00`;
    let d = await api.getDoseOccurrence(P, occ.occurrence_id); const original = d.events[0];
    // sai quy tắc: thiếu lý do, thiếu giờ, sai trạng thái
    assert.equal((await fail(api.reportDoseEvent(P, occ.occurrence_id, { type: 'AMEND_TAKEN', expected_version: d.version, reported_taken_at: at('08:10') }, 'a-0'))).code, 'VALIDATION_FAILED');
    assert.equal((await fail(api.reportDoseEvent(P, occ.occurrence_id, { type: 'AMEND_TAKEN', expected_version: d.version, reason: 'x' }, 'a-0b'))).code, 'VALIDATION_FAILED');
    // sửa giờ
    const req = { type: 'AMEND_TAKEN' as const, expected_version: d.version, reported_taken_at: at('08:10'), reason: 'Sửa thời điểm nhập nhầm' };
    const r1 = await api.reportDoseEvent(P, occ.occurrence_id, req, 'a-1'); const r2 = await api.reportDoseEvent(P, occ.occurrence_id, req, 'a-1');
    assert.equal(r1.status, 'CONFIRMED'); assert.deepEqual(r1, r2);
    d = await api.getDoseOccurrence(P, occ.occurrence_id); assert.equal(d.events.length, 2); assert.equal(d.status, 'CONFIRMED');
    assert.equal(d.current_event?.reported_taken_at, at('08:10')); assert.deepEqual(d.events[0], original); // bản gốc không đổi
    assert.equal(A.doseEventLabel(d.events[1]), 'Hiệu chỉnh: Sửa thời điểm nhập nhầm');
    // phiên bản cũ bị chặn
    assert.equal((await fail(api.reportDoseEvent(P, occ.occurrence_id, { ...req, expected_version: 1 }, 'a-2'))).code, 'VERSION_CONFLICT');
    // bỏ xác nhận nhầm → chưa xác nhận, cho ghi nhận lại; không hiệu chỉnh được khi chưa xác nhận
    const r3 = await api.reportDoseEvent(P, occ.occurrence_id, { type: 'RETRACT_CONFIRMATION', expected_version: d.version, reason: 'Bấm nhầm' }, 'a-3');
    assert.equal(r3.status, 'NOT_REPORTED'); d = await api.getDoseOccurrence(P, occ.occurrence_id);
    assert.equal(d.status, 'NOT_REPORTED'); assert.equal(d.current_event, null); assert.deepEqual(d.allowed_actions, ['CONFIRM_TAKEN']); assert.equal(d.events.length, 3);
    assert.equal((await fail(api.reportDoseEvent(P, occ.occurrence_id, { ...req, expected_version: d.version }, 'a-4'))).code, 'RESOURCE_STATE_CONFLICT');
    assert.equal(A.doseEventLabel(d.events[2]), 'Bỏ xác nhận nhầm: Bấm nhầm');
    // ghi nhận lại để các bước sau vẫn thấy Thuốc A đã xác nhận
    await api.reportDoseEvent(P, occ.occurrence_id, { type: 'CONFIRM_TAKEN', expected_version: d.version, reported_taken_at: at('08:20') }, 'a-5');
    d = await api.getDoseOccurrence(P, occ.occurrence_id); assert.equal(d.status, 'CONFIRMED'); assert.equal(d.events.length, 4);
    const h = (await api.getDoseHistory(P, today, today)).items.find((i) => i.medication_name === 'Thuốc A')!; assert.equal(h.events.length, 4); // dấu vết đầy đủ
  });
  await test('tiện ích hiệu chỉnh: kiểm tra, dựng lệnh, Idempotency theo nội dung, nhãn Trước/Sau', async () => {
    assert.equal(A.validateReportedTime(''), 'Vui lòng nhập thời điểm tự báo'); assert.ok(A.validateReportedTime('25:00')); assert.equal(A.validateReportedTime('08:10'), null);
    assert.ok(A.validateAmendReason('  ')); assert.ok(A.validateAmendReason('x'.repeat(201))); assert.equal(A.validateAmendReason(A.DEFAULT_AMEND_REASON), null);
    const occ: any = { occurrence_id: 'o', scheduled_at: '2026-11-12T01:00:00Z', timezone: 'Asia/Ho_Chi_Minh', version: 2, current_event: { reported_taken_at: '2026-11-12T01:05:00Z' } };
    const tz = 'Asia/Ho_Chi_Minh';
    assert.equal(A.reportedAtFor(occ, '08:10', tz), '2026-11-12T08:10:00+07:00');
    assert.deepEqual(A.initialAmendDraft(occ, tz), { time: '08:05', status: 'CONFIRMED', reason: A.DEFAULT_AMEND_REASON });
    const amend = A.buildAmendRequest(occ, { time: '08:10', status: 'CONFIRMED', reason: ' Sửa ' }, tz);
    assert.deepEqual(amend, { type: 'AMEND_TAKEN', expected_version: 2, reported_taken_at: '2026-11-12T08:10:00+07:00', reason: 'Sửa' });
    const retract = A.buildAmendRequest(occ, { time: '08:10', status: 'RETRACTED', reason: 'Nhầm' }, tz);
    assert.deepEqual(retract, { type: 'RETRACT_CONFIRMATION', expected_version: 2, reason: 'Nhầm' }); assert.ok(!('reported_taken_at' in retract));
    assert.notEqual(A.amendSignature(amend), A.amendSignature({ ...amend, reason: 'Khác' })); assert.equal(A.amendSignature(amend), A.amendSignature({ ...amend }));
    assert.equal(A.amendBeforeLabel(occ, tz), '08:05 · Đã xác nhận'); assert.equal(A.amendAfterLabel({ time: '08:10', status: 'CONFIRMED', reason: 'x' }), '08:10 · Đã xác nhận');
    assert.equal(A.validateReportedNotFuture(occ, '08:10', tz, Date.parse('2026-11-12T02:00:00Z')), null); // 08:10+07 = 01:10Z, đã qua
    assert.equal(A.validateReportedNotFuture(occ, '23:00', tz, Date.parse('2026-11-12T02:00:00Z')), 'Thời điểm tự báo không được ở tương lai');
    assert.equal(A.doseEventLabel({ type: 'CONFIRM_TAKEN', reason: null }), 'Xác nhận');
  });
  await test('dừng lịch: ngừng từ hôm nay, giữ ghi nhận cũ, dừng lại → conflict', async () => {
    const s = (await api.listSchedules(P)).items.find((x) => x.medication_name === 'Tuần-đúng')!;
    const r = await api.stopSchedule(P, s.schedule_id, { expected_version: s.version }, 'k-stop-1'); assert.equal(r.status, 'STOPPED');
    assert.ok(!(await todayApiMock.getToday(P, today)).occurrences.some((x) => x.medication_name === 'Tuần-đúng'));
    assert.equal((await fail(api.stopSchedule(P, s.schedule_id, { expected_version: r.version }, 'k-stop-2'))).code, 'RESOURCE_STATE_CONFLICT');
    const thuocA = (await api.listSchedules(P)).items.find((x) => x.medication_name === 'Thuốc A')!;
    await api.stopSchedule(P, thuocA.schedule_id, { expected_version: thuocA.version }, 'k-stop-3');
    assert.equal((await api.getDoseHistory(P, today, today)).items.some((i) => i.medication_name === 'Thuốc A' && i.status === 'CONFIRMED'), true);
  });
  await test('mock: tên chứa network/timeout/conflict giả lập lỗi', async () => {
    assert.equal((await fail(api.createSchedule(P, body('network-x'), 'k-n'))).code, 'NETWORK_ERROR');
    assert.equal((await fail(api.createSchedule(P, body('timeout-x'), 'k-t'))).code, 'TIMEOUT_ERROR');
    assert.equal((await fail(api.createSchedule(P, body('conflict-x'), 'k-c'))).code, 'VERSION_CONFLICT');
  });
  await test('lỗi: thông báo cho lệnh ghi khi mạng lỗi (chưa rõ kết quả)', async () => {
    const net = new ApiError('NETWORK_ERROR'); assert.match(toMedicationErrorMessage(net, true), /Chưa rõ/); assert.equal(toMedicationErrorMessage(net, false), 'Không thể kết nối tới máy chủ');
    assert.match(toMedicationErrorMessage(new ApiError('VERSION_CONFLICT', 409), true), /cập nhật ở nơi khác/);
    assert.match(toMedicationErrorMessage(new ApiError('ACCESS_DENIED', 403)), /không có quyền/);
  });
  await test('occurrenceId encode/parse', async () => {
    const id = occurrenceId('sch_test_0001', '2026-11-12', '08:00'); assert.deepEqual(parseOccurrenceId(id), { scheduleId: 'sch_test_0001', date: '2026-11-12', time: '08:00' }); assert.equal(parseOccurrenceId('bad'), null);
  });
  await test('validators', async () => {
    assert.equal(V.validateMedicationName(' '), 'Vui lòng nhập tên thuốc'); assert.equal(V.validateMedicationName('A'), null);
    assert.equal(V.validateTime('7:00'), 'Giờ không hợp lệ (ví dụ 20:00)'); assert.equal(V.validateTime('24:00') !== null, true); assert.equal(V.validateTime('20:05'), null);
    assert.equal(V.validateStartDate('2026-02-30'), 'Ngày không hợp lệ (YYYY-MM-DD)'); assert.equal(V.validateStartDate('2026-11-12'), null);
    assert.equal(V.validateEndDate('2026-11-12', '2026-11-01'), 'Ngày kết thúc phải từ ngày bắt đầu trở đi.'); assert.equal(V.validateEndDate('2026-11-12', ''), null);
    assert.equal(V.validateWeekdays({ ...M.emptyDraft(), repeat: 'WEEKLY', weekdays: [] }), 'Hãy chọn ít nhất một ngày trong tuần.'); assert.equal(V.validateWeekdays(M.emptyDraft()), null);
  });
  await test('mapper: nhãn lặp và draft ↔ request', async () => {
    assert.equal(M.repeatLabel({ type: 'DAILY', local_times: ['08:00'], start_date: today }), 'Hằng ngày');
    assert.equal(M.repeatLabel({ type: 'WEEKLY', local_times: ['08:00'], start_date: today, weekdays: [0, 3, 1] }), 'Ngày trong tuần · T2, T4, CN');
    const d = { ...M.emptyDraft(), name: ' Thuốc B ', repeat: 'WEEKLY' as const, weekdays: [1, 5], endDate: '' };
    const r = M.draftToCreateRequest(d, 'Asia/Ho_Chi_Minh'); assert.equal(r.medication_name, 'Thuốc B'); assert.deepEqual(r.recurrence.weekdays, [1, 5]); assert.equal(r.recurrence.end_date, null);
    assert.equal('weekdays' in M.draftToRecurrence(M.emptyDraft()), false);
  });
  await test('quy tắc backend cho lịch: lịch đã dừng không sửa hoặc dừng tiếp được; thông báo lỗi theo bảng mã lỗi của backend', async () => {
    const created = await api.createSchedule(P, body('Thuốc test dừng'), 'stp-c'); const stopped = await api.stopSchedule(P, created.schedule_id, { expected_version: created.version }, 'stp-s');
    assert.equal(stopped.status, 'STOPPED');
    await assert.rejects(api.updateSchedule(P, created.schedule_id, { expected_version: stopped.version, medication_name: 'Sửa' }, 'stp-u'), (e: any) => e.code === 'RESOURCE_STATE_CONFLICT'); // không được bật lại bằng cách sửa
    await assert.rejects(api.stopSchedule(P, created.schedule_id, { expected_version: stopped.version }, 'stp-s2'), (e: any) => e.code === 'RESOURCE_STATE_CONFLICT');
    assert.equal((await api.getSchedule(P, created.schedule_id)).status, 'STOPPED');
    const m = (code: string, extra: any = {}) => toScheduleErrorMessage(new ApiError(code, 409, extra), true);
    assert.equal(m('VERSION_CONFLICT'), 'Lịch thuốc đã được cập nhật ở nơi khác. Vui lòng tải lại dữ liệu mới nhất.'); assert.equal(m('RESOURCE_STATE_CONFLICT'), 'Lịch thuốc này đã dừng, không thể thao tác tiếp.');
    assert.equal(m('ACCESS_DENIED'), 'Bạn không có quyền thao tác trên hồ sơ này.'); assert.equal(m('RESOURCE_NOT_FOUND'), 'Lịch thuốc hoặc hồ sơ không tồn tại.'); assert.equal(m('INTERNAL_ERROR'), 'Hệ thống gián đoạn. Vui lòng thử lại sau giây lát.');
    assert.equal(m('VALIDATION_FAILED', { serverMessage: 'end_date must not be before start_date' }), 'end_date must not be before start_date'); assert.match(m('VALIDATION_FAILED'), /chưa hợp lệ/); assert.match(m('OPERATION_KEY_REUSED'), /nội dung khác/);
    assert.ok(isStaleScheduleError(new ApiError('VERSION_CONFLICT', 409)) && isStaleScheduleError(new ApiError('RESOURCE_STATE_CONFLICT', 409)) && !isStaleScheduleError(new ApiError('ACCESS_DENIED', 403)));
    assert.ok(toScheduleErrorMessage(new ApiError('NETWORK_ERROR'), true).length > 0); // lỗi mạng vẫn dùng thông báo chung
  });
  await test('API thật (fetch giả): đường dẫn, method, Idempotency-Key, Authorization, bóc envelope, dịch recurrence', async () => {
    const calls: any[] = [];
    const sched = { schedule_id: 'sch_1', profile_id: 'pr_1', status: 'ACTIVE', version: 1, medication_name: 'A', instructions: null, timezone: 'Asia/Ho_Chi_Minh', effective_at: '2026-11-09T08:00:00Z',
      recurrence: { type: 'WEEKDAYS', local_times: ['08:00'], start_date: '2026-11-10', days_of_week: [1, 7] } };
    (globalThis as any).fetch = async (url: string, init: any) => {
      calls.push({ url, ...init });
      const data = url.includes('?page=') ? { items: [sched], pagination: { page: 1, limit: 100, total_items: 1, total_pages: 1, has_more: false } } : url.endsWith('/sch_1') ? sched : {};
      return { status: 200, ok: true, headers: { get: () => null }, text: async () => JSON.stringify({ success: true, data, message: 'OK' }) };
    };
    await t.saveAccessToken('TKN');
    const list = await medicationApi.listSchedules('pr_1'); const one = await medicationApi.getSchedule('pr_1', 'sch_1');
    await medicationApi.createSchedule('pr_1', { ...body('A'), recurrence: { type: 'WEEKLY', local_times: ['08:00'], start_date: '2026-11-10', end_date: null, weekdays: [0, 1] } }, 'KEY1');
    await medicationApi.updateSchedule('pr_1', 'sch_1', { expected_version: 1, medication_name: 'B' }, 'KEY2');
    await medicationApi.stopSchedule('pr_1', 'sch_1', { expected_version: 2 }, 'KEY3'); await medicationApi.getDoseOccurrence('pr_1', 'occ_1');
    await medicationApi.reportDoseEvent('pr_1', 'occ_1', { type: 'CONFIRM_TAKEN', expected_version: 3, reported_taken_at: '2026-11-12T08:05:00+07:00' }, 'KEY4');
    await medicationApi.getDoseHistory('pr_1', '2026-11-06', '2026-11-12');
    const B = 'https://healthmata-api.onrender.com/api/v1/profiles/pr_1';
    const exp: [string, string, string | undefined][] = [
      ['GET', '/medication-schedules?page=1&limit=100', undefined], ['GET', '/medication-schedules/sch_1', undefined], ['POST', '/medication-schedules', 'KEY1'],
      ['PATCH', '/medication-schedules/sch_1', 'KEY2'], ['POST', '/medication-schedules/sch_1/stop', 'KEY3'], ['GET', '/dose-occurrences/occ_1', undefined],
      ['POST', '/dose-occurrences/occ_1/events', 'KEY4'], ['GET', '/dose-history?from=2026-11-06&to=2026-11-12', undefined],
    ];
    exp.forEach(([m, p, k], i) => { assert.equal(calls[i].method, m, p); assert.equal(calls[i].url, B + p); assert.equal(calls[i].headers.Authorization, 'Bearer TKN'); assert.equal(calls[i].headers['Idempotency-Key'], k, p); });
    assert.deepEqual(JSON.parse(calls[6].body), { type: 'CONFIRM_TAKEN', expected_version: 3, reported_taken_at: '2026-11-12T08:05:00+07:00' });
    // backend → nội bộ: WEEKDAYS → WEEKLY, 7 (Chủ nhật) → 0, end_date thiếu → null
    assert.equal(list.items.length, 1); assert.equal(list.items[0].recurrence.type, 'WEEKLY'); assert.deepEqual(list.items[0].recurrence.weekdays, [1, 0]); assert.equal(one.recurrence.end_date, null); assert.equal(one.instructions, null);
    // nội bộ → backend: WEEKLY → WEEKDAYS, 0 → 7, bỏ end_date rỗng
    const sent = JSON.parse(calls[2].body).recurrence; assert.deepEqual(sent, { type: 'WEEKDAYS', local_times: ['08:00'], start_date: '2026-11-10', days_of_week: [1, 7] });
    assert.equal('expected_version' in JSON.parse(calls[3].body) && JSON.parse(calls[3].body).expected_version, 1);
  });
  console.log(out.join('\n')); process.exit(out.some((x) => x.startsWith('FAIL')) ? 1 : 0);
})();
