import './setup';
import assert from 'node:assert/strict';
import { createReportService, MAX_SAVED_REPORTS, STALE_PROCESSING_MS } from '../src/features/reports/services/createReportService';
import { CHUNK_SIZE, chunk, createMemoryReportStore, secureReportStore } from '../src/features/reports/services/reportStorage';
import { analyzeRange, dailySummaries } from '../src/features/reports/utils/reportAnalysis';
import { rangeFor, validateReportRange } from '../src/features/reports/utils/reportPeriods';
import { buildReportText } from '../src/features/reports/utils/reportShare';
import { fmt, sleepComparison } from '../src/features/reports/utils/reportText';
import type { HealthRecordDto } from '../src/features/health/types';
import type { CreateReportInput } from '../src/features/reports/types';

const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => {
  try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); }
};
const TZ = 'Asia/Ho_Chi_Minh';
let n = 0;
const checkin = (date: string, time: string, answers: Record<string, string | number | null>): HealthRecordDto => ({
  record_id: `rec_${++n}`, profile_id: 'p1', kind: 'CHECKIN', metric: 'CHECKIN', value: '', unit: '', measured_at: `${date}T${time}:00+07:00`, source: 'SELF_REPORT', actor_name: 'Mai', version: 1, revisions: [], answers, questionnaire_version: 'v1',
});
const measure = (date: string): HealthRecordDto => ({ ...checkin(date, '08:00', {}), kind: 'MEASUREMENT', metric: 'HEART_RATE', value: '70', unit: 'bpm', answers: null });

(async () => {
  await test('kỳ báo cáo: đúng số ngày, kết thúc không sau hôm nay', async () => {
    assert.deepEqual(rangeFor(7, '2026-11-20'), { from: '2026-11-14', to: '2026-11-20', days: 7 });
    assert.equal(validateReportRange(7, '2026-11-14', '2026-11-20', '2026-11-20'), null);
    assert.match(validateReportRange(7, '2026-11-13', '2026-11-20', '2026-11-20')!.to!, /đúng khoảng 7 ngày/); // 8 ngày
    assert.match(validateReportRange(7, '2026-11-15', '2026-11-21', '2026-11-20')!.to!, /không sau hôm nay/); // kết thúc ở tương lai
    assert.deepEqual(validateReportRange(5, '2026-11-14', '2026-11-18', '2026-11-20'), { period: 'Chọn một kỳ báo cáo hợp lệ' });
    assert.deepEqual(validateReportRange(7, '14/11/2026', '2026-11-20', '2026-11-20'), { from: 'Ngày không hợp lệ (YYYY-MM-DD)' });
  });

  await test('phân tích: câu trả lời hợp lệ gần nhất trong ngày, ngày thiếu để trống, biểu hiện gộp cả ngày, bỏ qua số đo và ngoài kỳ', async () => {
    const range = rangeFor(5, '2026-11-20'); // 16–20/11
    const recs = [
      checkin('2026-11-16', '08:00', { sleepHours: 6, feeling: 3, stress: 2, symptom: 'headache', sleepQuality: 3, activityMinutes: 30 }),
      checkin('2026-11-16', '20:00', { sleepHours: 7, feeling: 4, stress: 4, symptom: 'none', sleepQuality: null }), // gần nhất: ngủ 7; sleepQuality bỏ qua → giữ 3
      checkin('2026-11-18', '09:00', { sleepHours: 8, feeling: 5, stress: 5, symptom: 'fatigue', sleepQuality: 5, activityMinutes: 60 }),
      checkin('2026-11-19', '09:00', { sleepHours: 5, feeling: 2, stress: 1, symptom: 'none', sleepQuality: 1, activityMinutes: 0 }),
      checkin('2026-11-10', '09:00', { sleepHours: 9, feeling: 5 }), // ngoài kỳ
      measure('2026-11-17'), // số đo không phải hỏi đáp
    ];
    const d = dailySummaries(recs, range, TZ);
    assert.deepEqual(d.map((x) => x.date), ['2026-11-16', '2026-11-18', '2026-11-19']); // ngày 17 và 20 trống, không bù 0
    assert.deepEqual([d[0].sleepHours, d[0].feeling, d[0].sleepQuality, d[0].symptoms, d[0].noSymptom], [7, 4, 3, ['headache'], true]);
    const a = analyzeRange(recs, range, TZ);
    assert.deepEqual([a.records, a.covered, a.sleepCount, a.headaches, a.fatigue], [4, 3, 3, 1, 1]);
    assert.equal(a.sleep, (7 + 8 + 5) / 3); assert.equal(fmt(a.sleep), '6,7');
    assert.deepEqual(a.categoryScores.map((x) => Math.round(x as number)), [Math.round(((3 - 1) * 25 + 100 + 0) / 3), Math.round((100 + 100 + 0) / 3), Math.round(((4 - 1) * 25 + 100 + 25) / 3), Math.round(((5 - 4) * 25 + 0 + 100) / 3)].map((_, i) => [Math.round((50 + 100 + 0) / 3), Math.round((100 + 100 + 0) / 3), Math.round((75 + 100 + 25) / 3), Math.round((25 + 0 + 100) / 3)][i]));
    assert.ok(a.categoryScores.every((v) => v !== null));

    assert.equal(
      a.score,
      Math.round(
        a.categoryScores.reduce<number>((s, v) => s + (v ?? 0), 0) / 4
      )
    );
    assert.equal(a.cooccurrence, 1); // chỉ ngày 18: có biểu hiện và căng thẳng 5 (ngày 16 lượt có biểu hiện căng thẳng 2)
  });

  await test('chưa đủ dữ liệu: điểm là null, không bịa số; so sánh cần 3 ngày ở mỗi kỳ', async () => {
    const range = rangeFor(3, '2026-11-20');
    const a = analyzeRange([checkin('2026-11-20', '08:00', { sleepHours: 6, feeling: 3 })], range, TZ);
    assert.deepEqual([a.score, a.categoryScores.filter((x) => x === null).length, a.cooccurrence], [null, 3, 0]); // chỉ có cảm nhận
    assert.equal(analyzeRange([], range, TZ).sleep, null);
    const base = { analysis: { ...a, sleep: 7, sleepCount: 3 }, previous: { sleep: 6, sleepCount: 3 } } as any;
    assert.equal(sleepComparison(base), 'Thời lượng ngủ trung bình thay đổi +1 giờ so với kỳ trước có cùng độ dài.');
    assert.match(sleepComparison({ ...base, previous: { sleep: 6, sleepCount: 2 } }), /ít nhất 3 ngày/); assert.match(sleepComparison({ ...base, previous: null }), /ít nhất 3 ngày/);
    assert.equal(sleepComparison({ ...base, previous: { sleep: 8, sleepCount: 4 } }), 'Thời lượng ngủ trung bình thay đổi -1 giờ so với kỳ trước có cùng độ dài.');
  });

  await test('kho báo cáo chia mảnh nhỏ: ghi và đọc lại đúng, báo cáo thiếu mảnh bị coi là hỏng, tách theo tài khoản', async () => {
    const big = JSON.stringify({ x: 'ă'.repeat(CHUNK_SIZE * 3 + 17) });
    assert.equal(chunk(big).join(''), big); assert.ok(chunk(big).every((p) => p.length <= CHUNK_SIZE));
    await secureReportStore.put('acc1', 'RPT-1', big); await secureReportStore.put('acc2', 'RPT-9', '{"a":1}');
    assert.equal(await secureReportStore.get('acc1', 'RPT-1'), big); assert.deepEqual(await secureReportStore.list('acc1'), ['RPT-1']); assert.deepEqual(await secureReportStore.list('acc2'), ['RPT-9']);
    await secureReportStore.remove('acc1', 'RPT-1'); assert.equal(await secureReportStore.get('acc1', 'RPT-1'), null); assert.deepEqual(await secureReportStore.list('acc1'), []);
    assert.equal(await secureReportStore.get('acc2', 'RPT-9'), '{"a":1}');
  });

  await test('tạo báo cáo: đang xử lý rồi sẵn sàng, giữ nguyên nội dung khi dữ liệu nguồn đổi sau đó, kèm thuốc khi chọn, giữ tối đa 10 bản', async () => {
    let records: HealthRecordDto[] = [checkin('2026-11-19', '08:00', { sleepHours: 6, feeling: 3, stress: 2, symptom: 'none', sleepQuality: 3, activityMinutes: 30 }), measure('2026-11-19')];
    let calls = 0; let clock = new Date('2026-11-20T02:00:00Z'); let seq = 0;
    const svc = createReportService({
      blobs: createMemoryReportStore(), now: () => clock, newId: () => `RPT-${String(++seq).padStart(3, '0')}`,
      listRecords: async () => { calls += 1; return records; },
      medicineSummary: async () => ({ schedules: 2, events: 5 }),
    });
    const input: CreateReportInput = { profileId: 'p1', ownerName: 'Ngọc Mai', timezone: TZ, scope: { ...rangeFor(7, '2026-11-20'), medicines: true } };
    const r = await svc.create('acc', input); assert.deepEqual([r.id, r.status, r.analysis, r.analyzer], ['RPT-001', 'PROCESSING', null, 'on-device-1']);
    assert.equal((await svc.list('acc'))[0].status, 'PROCESSING'); await svc.settled();
    let saved = (await svc.get('acc', 'RPT-001'))!; assert.equal(saved.status, 'READY'); assert.deepEqual([saved.analysis?.records, saved.analysis?.covered, saved.medicine], [1, 1, { schedules: 2, events: 5 }]);
    assert.deepEqual(saved.sourceRecordIds, [records[0].record_id]); assert.equal(calls, 2); // kỳ này và kỳ trước
    // sửa dữ liệu nguồn sau đó: bản đã lưu không đổi
    records = [...records, checkin('2026-11-18', '08:00', { sleepHours: 9 })]; saved = (await svc.get('acc', 'RPT-001'))!; assert.equal(saved.analysis?.records, 1);
    // không chọn thuốc: không có tóm tắt thuốc; lỗi khi lấy dữ liệu: báo lỗi, không treo
    await svc.create('acc', { ...input, scope: { ...input.scope, medicines: false } }); await svc.settled(); assert.equal((await svc.get('acc', 'RPT-002'))!.medicine, null);
    const bad = createReportService({ blobs: createMemoryReportStore(), listRecords: async () => { throw new Error('x'); }, newId: () => 'RPT-X' });
    await bad.create('acc', input); await bad.settled(); const failed = (await bad.get('acc', 'RPT-X'))!; assert.deepEqual([failed.status, failed.error], ['FAILED', 'Chưa tạo được báo cáo. Hãy thử lại.']);
    // giữ tối đa 10 bản
    for (let i = 0; i < 12; i += 1) { clock = new Date(clock.getTime() + 1000); await svc.create('acc', input); }
    await svc.settled(); const all = await svc.list('acc'); assert.equal(all.length, MAX_SAVED_REPORTS); assert.equal(all[0].id, 'RPT-014');
    assert.ok(!all.some((x) => x.id === 'RPT-001')); // bản cũ nhất bị bỏ
    // tách theo tài khoản; xóa hết báo cáo của một tài khoản không đụng tài khoản khác
    assert.equal((await svc.list('acc_khac')).length, 0);
    await svc.create('acc_khac', input); await svc.settled(); await svc.removeAll('acc'); assert.equal((await svc.list('acc')).length, 0); assert.equal((await svc.list('acc_khac')).length, 1);
  });

  await test('báo cáo "đang xử lý" bị bỏ dở (app tắt giữa chừng) thì thành lỗi để tạo lại; xem trước không lưu', async () => {
    const blobs = createMemoryReportStore(); let clock = new Date('2026-11-20T02:00:00Z');
    const svc = createReportService({ blobs, now: () => clock, listRecords: async () => [], newId: () => 'RPT-OLD' });
    await blobs.put('acc', 'RPT-OLD', JSON.stringify({ id: 'RPT-OLD', status: 'PROCESSING', createdAt: clock.toISOString(), profileId: 'p', scope: { days: 7 } }));
    assert.equal((await svc.list('acc'))[0].status, 'PROCESSING'); // mới tạo: còn đợi
    clock = new Date(clock.getTime() + STALE_PROCESSING_MS + 1000); const l = await svc.list('acc'); assert.deepEqual([l[0].status, l[0].error], ['FAILED', 'Báo cáo chưa tạo xong. Hãy tạo lại.']);
    const input: CreateReportInput = { profileId: 'p', ownerName: 'x', timezone: TZ, scope: { ...rangeFor(7, '2026-11-20'), medicines: false } };
    const p = await svc.analyze(input); assert.equal(p.analysis?.records, 0); assert.equal((await svc.list('acc')).length, 1); // chỉ xem trước: không thêm báo cáo
  });

  await test('bản văn bản để chia sẻ: có đủ các phần, không kèm lời khuyên điều trị', async () => {
    const recs = [checkin('2026-11-19', '08:00', { sleepHours: 6, feeling: 3, stress: 4, symptom: 'headache', sleepQuality: 3, activityMinutes: 30 })];
    const range = rangeFor(7, '2026-11-20'); const analysis = analyzeRange(recs, range, TZ);
    const text = buildReportText({ id: 'RPT-001', status: 'READY', profileId: 'p', ownerName: 'Ngọc Mai', timezone: TZ, createdAt: '2026-11-20T02:00:00.000Z', analyzer: 'on-device-1', scope: { ...range, medicines: true }, analysis, previous: { sleep: null, sleepCount: 0 }, medicine: { schedules: 1, events: 2 }, sourceRecordIds: [] });
    for (const s of ['Báo cáo sức khỏe · Ngọc Mai', '7 ngày · 2026-11-14 – 2026-11-20', 'RPT-001', 'TỔNG QUAN TRONG KỲ', 'Thời lượng ngủ tự báo trung bình 6 giờ từ 1 ngày trả lời.', 'ĐIỂM THEO DÕI MẪU: 56/100', 'YẾU TỐ XUẤT HIỆN CÙNG NHAU', '11-19 | 6 | 4 | Đau đầu', 'Số lịch thuốc: 1', 'không phải chẩn đoán']) assert.ok(text.includes(s), s);
  });
  console.log(out.join('\n'));
})();
