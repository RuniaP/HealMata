import './setup';
import assert from 'node:assert/strict';
import { createReminderService } from '../src/features/reminders/services/createReminderService';
import { createMemoryPort } from '../src/features/reminders/services/notificationPort';
import type { StoredReminderPreference } from '../src/features/reminders/services/reminderPreferenceService';
import { MAX_PENDING_REMINDERS, REMINDER_CONTENT, occursOnDate, planReminders } from '../src/features/reminders/utils/reminderPlan';
import type { ScheduleDto } from '../src/features/medication/types';

const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => {
  try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); }
};
const NOW = new Date('2026-11-20T01:00:00Z'); // 08:00 thứ Sáu 20/11/2026 giờ Việt Nam
const sch = (id: string, p: Partial<ScheduleDto> & { rec?: Partial<ScheduleDto['recurrence']> } = {}): ScheduleDto => ({
  schedule_id: id, profile_id: 'pr_1', medication_name: 'Amlodipine 5mg', instructions: null, timezone: 'Asia/Ho_Chi_Minh', status: 'ACTIVE', version: 1, effective_at: null,
  recurrence: { type: 'DAILY', local_times: ['08:00', '20:00'], start_date: '2026-11-01', end_date: null, ...p.rec },
  ...(({ rec, ...rest }) => rest)(p),
});
const prefsStore = () => {
  const m = new Map<string, StoredReminderPreference>();
  return { load: async (a: string) => m.get(a) ?? { enabled: false, plan: null }, save: async (a: string, v: StoredReminderPreference) => { m.set(a, v); } };
};
const rig = (schedules: Record<string, ScheduleDto[]>, port = createMemoryPort(), clock = { now: NOW }) => {
  const calls = { list: 0 };
  const svc = createReminderService({ port, prefs: prefsStore(), now: () => clock.now, listSchedules: async (id) => { calls.list += 1; if (!schedules[id]) throw new Error('boom'); return schedules[id]; } });
  return { port, svc, calls, clock };
};

(async () => {
  await test('quy tắc ngày: DAILY, WEEKLY theo thứ, ONCE đúng ngày, giới hạn ngày bắt đầu/kết thúc', async () => {
    const d = { type: 'DAILY' as const, local_times: ['08:00'], start_date: '2026-11-10', end_date: '2026-11-12' };
    assert.ok(!occursOnDate(d, '2026-11-09')); assert.ok(occursOnDate(d, '2026-11-10')); assert.ok(occursOnDate(d, '2026-11-12')); assert.ok(!occursOnDate(d, '2026-11-13'));
    const w = { type: 'WEEKLY' as const, local_times: ['08:00'], start_date: '2026-11-01', end_date: null, weekdays: [0, 6] };
    assert.ok(occursOnDate(w, '2026-11-21')); /* thứ Bảy */ assert.ok(occursOnDate(w, '2026-11-22')); /* Chủ nhật */ assert.ok(!occursOnDate(w, '2026-11-20')); /* thứ Sáu */
    const o = { type: 'ONCE' as const, local_times: ['09:00'], start_date: '2026-11-21', end_date: null };
    assert.ok(occursOnDate(o, '2026-11-21')); assert.ok(!occursOnDate(o, '2026-11-22'));
  });

  await test('lập kế hoạch: 3 ngày tới, chỉ tương lai, chỉ lịch đang hiệu lực, đúng thứ tự, id ổn định', async () => {
    const list = [
      sch('s1'),
      sch('s2', { rec: { type: 'WEEKLY', weekdays: [6], local_times: ['07:00'] } }),
      sch('s3', { rec: { type: 'ONCE', start_date: '2026-11-21', local_times: ['09:00'] } }),
      sch('s4', { status: 'STOPPED' }),
      sch('s5', { rec: { local_times: ['21:00'], end_date: '2026-11-20' } }),
    ];
    const plan = planReminders(list, NOW);
    // s1: 20/11 20:00; 21/11 08:00, 20:00; 22/11 08:00, 20:00 (08:00 hôm nay đã qua) = 5; s2: 21/11 07:00; s3: 21/11 09:00; s5: 20/11 21:00
    assert.equal(plan.length, 8);
    assert.deepEqual(plan.map((p) => `${p.date} ${p.time}`), ['2026-11-20 20:00', '2026-11-20 21:00', '2026-11-21 07:00', '2026-11-21 08:00', '2026-11-21 09:00', '2026-11-21 20:00', '2026-11-22 08:00', '2026-11-22 20:00']);
    assert.ok(!plan.some((p) => p.scheduleId === 's4')); // lịch đã dừng không có lời nhắc
    assert.ok(plan.every((p) => new Date(p.fireAt).getTime() > NOW.getTime()));
    assert.equal(plan[0].fireAt, '2026-11-20T20:00:00+07:00');
    assert.equal(new Set(plan.map((p) => p.id)).size, plan.length);
    assert.deepEqual(planReminders(list, NOW).map((p) => p.id), plan.map((p) => p.id)); // ổn định giữa các lần
  });

  await test('giới hạn số lời nhắc đang chờ; thông báo không chứa tên thuốc', async () => {
    const many = [sch('m1', { rec: { local_times: Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:30`) } })];
    assert.equal(planReminders(many, NOW, 3).length <= MAX_PENDING_REMINDERS, true); assert.equal(planReminders(many, NOW, 3).length, MAX_PENDING_REMINDERS);
    assert.ok(!/amlodipine|mg/i.test(REMINDER_CONTENT.title + REMINDER_CONTENT.body));
    const p = planReminders([sch('s1')], NOW)[0]; assert.deepEqual(Object.keys(p).sort(), ['date', 'fireAt', 'id', 'occurrenceId', 'profileId', 'scheduleId', 'time']);
  });

  await test('bật khi chưa có quyền: lưu lựa chọn, cần xin quyền, chưa đặt gì; xin quyền xong thì cập nhật', async () => {
    const { svc, port } = rig({ pr_1: [sch('s1')] });
    let st = await svc.status('acc'); assert.deepEqual([st.enabled, st.stale, st.permission], [false, false, 'undetermined']);
    const r = await svc.enable('acc', ['pr_1']); assert.equal(r.needsPermission, true); assert.equal(port.scheduled().length, 0);
    st = await svc.status('acc'); assert.equal(st.enabled, true); assert.equal(st.stale, true); // đã bật nhưng chưa chuẩn bị
    assert.equal(await svc.requestPermission(), 'granted');
    const plan = await svc.update('acc', ['pr_1']);
    assert.equal(plan.count, 5); assert.equal(port.scheduled().length, 5); assert.equal(plan.schedules, 1); assert.equal(plan.next.length, 3);
    assert.deepEqual(port.lastContent, REMINDER_CONTENT);
    st = await svc.status('acc'); assert.equal(st.stale, false); assert.equal(st.plan?.count, 5); assert.equal(st.scheduledCount, 5);
  });

  await test('bị từ chối hẳn: không đặt được, báo NO_PERMISSION; chưa bật thì NOT_ENABLED', async () => {
    const { svc, port } = rig({ pr_1: [sch('s1')] }, createMemoryPort({ permission: 'denied', canAsk: false }));
    await assert.rejects(svc.update('acc', ['pr_1']), (e: any) => e.code === 'NOT_ENABLED');
    assert.equal((await svc.enable('acc', ['pr_1'])).needsPermission, true);
    assert.equal(await svc.requestPermission(), 'denied');
    await assert.rejects(svc.update('acc', ['pr_1']), (e: any) => e.code === 'NO_PERMISSION'); assert.equal(port.scheduled().length, 0);
    assert.equal(await svc.refreshIfEnabled('acc', ['pr_1']), null); // không ném lỗi
  });

  await test('tắt: hủy mọi lời nhắc, bỏ kế hoạch; bật lại đặt lại', async () => {
    const { svc, port } = rig({ pr_1: [sch('s1')] }, createMemoryPort({ permission: 'granted' }));
    assert.equal((await svc.enable('acc', ['pr_1'])).plan?.count, 5);
    await svc.disable('acc'); assert.equal(port.scheduled().length, 0);
    const st = await svc.status('acc'); assert.deepEqual([st.enabled, st.plan, st.stale], [false, null, false]);
    assert.equal((await svc.enable('acc', ['pr_1'])).plan?.count, 5);
  });

  await test('sửa hoặc dừng lịch: làm mới bỏ lời nhắc của lịch đã dừng; nhiều hồ sơ gộp lại', async () => {
    const data: Record<string, ScheduleDto[]> = { pr_1: [sch('s1')], pr_2: [sch('s9', { profile_id: 'pr_2', rec: { local_times: ['22:00'] } })] };
    const { svc, port } = rig(data, createMemoryPort({ permission: 'granted' }));
    await svc.enable('acc', ['pr_1', 'pr_2']); assert.equal(port.scheduled().length, 5 + 3);
    assert.deepEqual([...new Set(port.scheduled().map((p) => p.profileId))].sort(), ['pr_1', 'pr_2']);
    data.pr_1 = [sch('s1', { status: 'STOPPED' })]; // dừng lịch
    assert.equal((await svc.refreshIfEnabled('acc', ['pr_1', 'pr_2']))?.count, 3);
    assert.ok(port.scheduled().every((p) => p.scheduleId === 's9'));
  });

  await test('lỗi khi lấy lịch hoặc khi đặt: giữ nguyên lời nhắc và kế hoạch cũ', async () => {
    const data: Record<string, ScheduleDto[]> = { pr_1: [sch('s1')] };
    const { svc, port } = rig(data, createMemoryPort({ permission: 'granted' }));
    await svc.enable('acc', ['pr_1']); const before = port.scheduled().map((p) => p.id);
    await assert.rejects(svc.update('acc', ['pr_1', 'pr_loi']), (e: any) => e.code === 'LOAD_FAILED'); assert.deepEqual(port.scheduled().map((p) => p.id), before);
    port.setFail(true); await assert.rejects(svc.update('acc', ['pr_1']), (e: any) => e.code === 'SCHEDULE_FAILED');
    assert.equal((await svc.status('acc')).plan?.count, 5); assert.equal(await svc.refreshIfEnabled('acc', ['pr_1']), null);
  });

  await test('Cần cập nhật: kế hoạch quá 24 giờ, hoặc hệ điều hành đã xóa lời nhắc', async () => {
    const { svc, port, clock } = rig({ pr_1: [sch('s1')] }, createMemoryPort({ permission: 'granted' }));
    await svc.enable('acc', ['pr_1']); assert.equal((await svc.status('acc')).stale, false);
    clock.now = new Date(NOW.getTime() + 23 * 3600 * 1000); assert.equal((await svc.status('acc')).stale, false);
    clock.now = new Date(NOW.getTime() + 25 * 3600 * 1000); assert.equal((await svc.status('acc')).stale, true);
    clock.now = NOW; await port.cancelAll(); assert.equal((await svc.status('acc')).stale, true);
    await svc.update('acc', ['pr_1']); assert.equal((await svc.status('acc')).stale, false);
  });

  await test('cập nhật đồng thời dùng chung một lần chạy; mở thông báo chuyển đúng lần dùng', async () => {
    const { svc, port, calls } = rig({ pr_1: [sch('s1')] }, createMemoryPort({ permission: 'granted' }));
    await svc.enable('acc', ['pr_1']); calls.list = 0;
    const [a, b] = await Promise.all([svc.update('acc', ['pr_1']), svc.update('acc', ['pr_1'])]);
    assert.equal(calls.list, 1); assert.deepEqual(a, b);
    const got: unknown[] = []; const off = svc.onOpen((p) => got.push(p));
    const p0 = port.scheduled()[0]; port.open({ profileId: p0.profileId, scheduleId: p0.scheduleId, occurrenceId: p0.occurrenceId });
    assert.deepEqual(got, [{ profileId: 'pr_1', scheduleId: 's1', occurrenceId: p0.occurrenceId }]); off(); port.open({ profileId: 'x', scheduleId: 'y', occurrenceId: 'z' }); assert.equal(got.length, 1);
  });
  console.log(out.join('\n'));
})();
