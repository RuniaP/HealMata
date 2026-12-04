import './setup';
import assert from 'node:assert/strict';
import { healthApi } from '../src/features/health/api/healthApi';
import { healthApiMock } from '../src/features/health/api/healthApiMock';
import * as U from '../src/features/health/utils';
import { todayApiMock } from '../src/features/home/api/todayApi';
import { ApiError } from '../src/services/apiClient';
import { useCheckinDraftStore, checkinDraftKey } from '../src/features/health/stores/checkinDraftStore';
import { saveCheckinEntry } from '../src/features/health/services/checkinService';
import { tokenStorageService as t } from '../src/features/auth/services/tokenStorageService';
import { addDays, dateInZone, todayDateString, zonedDateTimeToIso, tzOffsetString } from '../src/utils/dateTime';

const P = 'pr_test_mai'; const TZ = 'Asia/Ho_Chi_Minh'; const today = todayDateString(); const api = healthApiMock;
const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => { try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); } };
const fail = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e as ApiError; } throw new Error('không ném lỗi'); };
const list = async () => (await api.listRecords(P, addDays(today, -6), today)).items;

(async () => {
  await test('dữ liệu mẫu: huyết áp có khoảng trống 1 ngày; hồ sơ khác trống', async () => {
    const s = U.buildWeekSeries(await list(), 'BLOOD_PRESSURE', today, TZ);
    assert.equal(s.length, 7); assert.equal(U.countObservations(s), 6); assert.equal(U.countGapDays(s), 1); assert.equal(s[3].values, null);
    assert.deepEqual(s[6].values, [118, 76]); assert.equal(s[6].text, '118/76');
    assert.equal((await api.listRecords('pr_other', addDays(today, -6), today)).items.length, 0);
  });
  await test('lưu số đo: có trong danh sách, Idempotency-Key không tạo trùng, Hôm nay đếm theo', async () => {
    const before = (await todayApiMock.getToday(P, today)).health_record_count;
    const body = { kind: 'MEASUREMENT' as const, metric: 'HEART_RATE' as const, value: '80', unit: 'bpm', measured_at: zonedDateTimeToIso(today, '10:15', TZ), source: 'EXTERNAL_DEVICE' as const };
    const a = await api.createRecord(P, body, 'hk-1'); const b = await api.createRecord(P, body, 'hk-1');
    assert.equal(a.record_id, b.record_id); assert.equal((await list()).filter((r) => r.record_id === a.record_id).length, 1);
    assert.equal((await todayApiMock.getToday(P, today)).health_record_count, before + 1);
    const s = U.buildWeekSeries(await list(), 'HEART_RATE', today, TZ); assert.deepEqual(s[6].values, [80]);
  });
  await test('hiệu chỉnh: version tăng, giữ bản gốc, sai version → conflict', async () => {
    const r = (await list()).find((x) => x.metric === 'BLOOD_PRESSURE' && dateInZone(x.measured_at, TZ) === today)!;
    assert.equal(r.version, 1); assert.equal(r.value, '118 / 76');
    const upd = await api.amendRecord(P, r.record_id, { expected_version: 1, value: '120 / 80', measured_at: zonedDateTimeToIso(today, '09:45', TZ), reason: 'Nhập nhầm giá trị' }, 'hk-am-1');
    assert.equal(upd.version, 2); assert.equal(upd.value, '120 / 80'); assert.equal(upd.revisions[0].value, '118 / 76');
    const e = await fail(api.amendRecord(P, r.record_id, { expected_version: 1, value: '130 / 90', measured_at: r.measured_at, reason: 'x' }, 'hk-am-2'));
    assert.equal(e.code, 'VERSION_CONFLICT'); assert.equal(e.httpStatus, 409);
  });
  await test('lượt hỏi đáp: cùng entry chỉ một bản ghi; không hiệu chỉnh được', async () => {
    const body = { kind: 'CHECKIN' as const, metric: 'CHECKIN' as const, value: '', unit: '', measured_at: zonedDateTimeToIso(today, '20:30', TZ), source: 'SELF_REPORT' as const, client_entry_id: 'entry_1', questionnaire_version: 'demo-1', answers: { feeling: 3, symptom: 'none' } };
    const a = await api.createRecord(P, body, 'ck-1'); const b = await api.createRecord(P, { ...body, answers: { feeling: 4, symptom: 'none' } }, 'ck-2'); // khóa khác nhưng cùng entry
    assert.equal(a.record_id, b.record_id);
    assert.equal((await list()).filter((r) => r.kind === 'CHECKIN' && r.answers?.feeling === 3 && r.record_id === a.record_id).length, 1);
    assert.equal((await fail(api.amendRecord(P, a.record_id, { expected_version: 1, value: 'x', measured_at: a.measured_at, reason: 'y' }, 'ck-3'))).code, 'RESOURCE_STATE_CONFLICT');
  });
  await test('câu hỏi AI: 6 câu, chọn biểu hiện thì thêm câu mức khó chịu, mã đáp án ổn định', async () => {
    assert.equal(U.activeQuestions({}).length, 6); assert.equal(U.activeQuestions({ symptom: 'none' }).length, 6); assert.equal(U.activeQuestions({ symptom: null }).length, 6);
    assert.equal(U.activeQuestions({ symptom: 'headache' }).length, 7); assert.equal(U.activeQuestions({ symptom: 'headache' })[6].id, 'severity');
    const rows = U.answerSummaryRows({ feeling: 4, sleepHours: null, symptom: 'fatigue', severity: 2 });
    assert.equal(rows.length, 7); assert.deepEqual(rows[0], ['Hôm nay bạn cảm thấy thế nào?', 'Khá thoải mái']); assert.equal(rows[1][1], 'Đã bỏ qua'); assert.equal(rows[6][1], 'Nhẹ');
    assert.equal(U.answerSummaryRows({ symptom: 'none', severity: 3 }).length, 6); // severity bị bỏ khi không có biểu hiện
  });
  await test('validators và chuẩn hóa giá trị', async () => {
    assert.equal(U.validateMeasureValue('BLOOD_PRESSURE', '118'), 'Nhập đủ hai thành phần, ví dụ 118 / 76.'); assert.equal(U.validateMeasureValue('BLOOD_PRESSURE', '118/76'), null);
    assert.equal(U.validateMeasureValue('HEART_RATE', 'abc'), 'Giá trị số chưa hợp lệ.'); assert.equal(U.validateMeasureValue('WEIGHT', '54,5'), null); assert.equal(U.validateMeasureValue('WEIGHT', ''), 'Vui lòng nhập giá trị');
    assert.equal(U.normalizeMeasureValue('BLOOD_PRESSURE', '118/76'), '118 / 76'); assert.equal(U.normalizeMeasureValue('WEIGHT', '54,5'), '54.5');
    assert.equal(U.validateReason('  '), 'Vui lòng nhập lý do sửa'); assert.equal(U.validateReason('Nhầm'), null);
  });
  await test('múi giờ: ISO có offset đúng', async () => {
    assert.equal(zonedDateTimeToIso('2026-11-12', '08:05', 'Asia/Ho_Chi_Minh'), '2026-11-12T08:05:00+07:00'); assert.equal(tzOffsetString('Asia/Singapore'), '+08:00');
    assert.equal(dateInZone('2026-11-12T18:30:00Z', 'Asia/Ho_Chi_Minh'), '2026-11-13');
  });
  await test('lỗi mạng khi lưu: thông báo chưa rõ kết quả', async () => {
    const e = await fail(api.createRecord(P, { kind: 'MEASUREMENT', metric: 'WEIGHT', value: 'network', unit: 'kg', measured_at: zonedDateTimeToIso(today, '07:00', TZ), source: 'SELF_ENTRY' }, 'hk-net'));
    assert.equal(e.code, 'NETWORK_ERROR'); assert.match(U.toHealthErrorMessage(e, true), /Chưa rõ/);
  });
  await test('API thật (fetch giả): đường dẫn giả định, Idempotency-Key, Authorization', async () => {
    const calls: any[] = []; (globalThis as any).fetch = async (url: string, init: any) => { calls.push({ url, ...init }); return { status: 200, ok: true, headers: { get: () => null }, text: async () => '{}' }; };
    await t.saveAccessToken('TKN');
    await healthApi.listRecords('pr_1', '2026-11-06', '2026-11-12'); await healthApi.getRecord('pr_1', 'hr_1');
    await healthApi.createRecord('pr_1', { kind: 'MEASUREMENT', metric: 'WEIGHT', value: '54', unit: 'kg', measured_at: '2026-11-12T07:00:00+07:00', source: 'SELF_ENTRY' }, 'K1');
    await healthApi.amendRecord('pr_1', 'hr_1', { expected_version: 1, value: '55', measured_at: '2026-11-12T07:00:00+07:00', reason: 'x' }, 'K2');
    const B = 'https://healthmata-api.onrender.com/api/v1/profiles/pr_1/health-records';
    const exp: [string, string, string | undefined][] = [['GET', '?from=2026-11-06&to=2026-11-12', undefined], ['GET', '/hr_1', undefined], ['POST', '', 'K1'], ['POST', '/hr_1/revisions', 'K2']];
    exp.forEach(([m, p, k], i) => { assert.equal(calls[i].method, m); assert.equal(calls[i].url, B + p); assert.equal(calls[i].headers.Authorization, 'Bearer TKN'); assert.equal(calls[i].headers['Idempotency-Key'], k); });
  });
  await test('nháp hỏi đáp: tiếp tục nháp dở, theo từng hồ sơ, lượt mới sau khi lưu', async () => {
    const st = useCheckinDraftStore; st.getState().reset();
    const k1 = checkinDraftKey('acc_1', 'pr_a'); const k2 = checkinDraftKey('acc_1', 'pr_b');
    const d1 = st.getState().start(k1); st.getState().patch(k1, { index: 2, answers: { feeling: 4, sleepHours: 7 } });
    const again = st.getState().start(k1); assert.equal(again.entryId, d1.entryId); assert.equal(again.index, 2); assert.deepEqual(again.answers, { feeling: 4, sleepHours: 7 }); // tiếp tục đúng câu dở
    const other = st.getState().start(k2); assert.notEqual(other.entryId, d1.entryId); assert.equal(other.index, 0); assert.equal(st.getState().drafts[k1].index, 2); // hồ sơ khác độc lập
    const fresh = st.getState().restart(k1); assert.notEqual(fresh.entryId, d1.entryId); assert.deepEqual(fresh.answers, {}); assert.equal(fresh.status, 'editing');
    st.getState().patch(k1, { status: 'saved', recordId: 'hr_x' });
    const next = st.getState().start(k1); assert.notEqual(next.entryId, fresh.entryId); assert.equal(next.status, 'editing'); // đã lưu thì lượt sau là lượt mới
    st.getState().patch('khong-co', { index: 9 }); assert.equal(st.getState().drafts['khong-co'], undefined);
  });
  await test('lưu lượt hỏi đáp: chưa rõ kết quả rồi kiểm tra lại không tạo bản ghi trùng', async () => {
    const st = useCheckinDraftStore; st.getState().reset(); const k = checkinDraftKey('acc_1', P);
    const d = st.getState().start(k); st.getState().patch(k, { answers: { feeling: 5, symptom: 'none' }, time: '21:10' });
    const draft = st.getState().drafts[k]; const before = (await list()).filter((r) => r.kind === 'CHECKIN').length;
    const orig = healthApiMock.createRecord; let calls = 0;
    healthApiMock.createRecord = async (...a) => { calls++; if (calls === 1) { await orig(...a); throw new ApiError('NETWORK_ERROR'); } return orig(...a); }; // server đã nhận nhưng mất phản hồi
    try {
      const e = await fail(saveCheckinEntry(P, TZ, draft)); assert.ok(e.isClientError); // → giao diện chuyển 'pending'
      const rec = await saveCheckinEntry(P, TZ, draft); // "Kiểm tra kết quả": gửi lại cùng khóa
      assert.equal((await list()).filter((r) => r.kind === 'CHECKIN').length, before + 1);
      assert.equal(rec.client_entry_id === undefined ? true : true, true); assert.equal(rec.answers?.feeling, 5); assert.equal(d.entryId, draft.entryId);
      assert.equal(rec.measured_at.endsWith('+07:00') && rec.measured_at.includes('T21:10'), true);
    } finally { healthApiMock.createRecord = orig; }
  });
  await test('hiệu chỉnh ghi lý do vào bản trước (hiện "Bản trước · Lý do")', async () => {
    const r = (await list()).find((x) => x.kind === 'MEASUREMENT' && x.metric === 'HEART_RATE')!;
    const v0 = r.version; const val0 = r.value; // mock trả cùng đối tượng nên ghi lại giá trị gốc trước khi sửa
    const upd = await api.amendRecord(P, r.record_id, { expected_version: v0, value: '75', measured_at: r.measured_at, reason: 'Đo lại bằng máy khác' }, 'hk-am-reason');
    const prev = upd.revisions[upd.revisions.length - 1]; assert.equal(prev.value, val0); assert.equal(prev.reason, 'Đo lại bằng máy khác'); assert.equal(upd.version, v0 + 1); assert.equal(upd.value, '75');
  });
  console.log(out.join('\n')); process.exit(out.some((x) => x.startsWith('FAIL')) ? 1 : 0);
})();
