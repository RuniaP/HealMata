import './setup';
import assert from 'node:assert/strict';
import { ApiError, CLIENT_ERROR, apiClient } from '../src/services/apiClient';
import { useConnectivityStore } from '../src/services/connectivity';
import { useAuthStore } from '../src/features/auth/stores/authStore';
import { tokenStorageService as t } from '../src/features/auth/services/tokenStorageService';
import { MAX_QUEUED_OPS, MAX_SERVER_ERROR_ATTEMPTS, QueueFullError, createSyncService } from '../src/features/sync/services/createSyncService';
import { createMemorySyncStorage } from '../src/features/sync/services/syncStorage';
import { queuedWrite } from '../src/features/sync/services/queuedWrite';
import { syncService } from '../src/features/sync/services/syncService';
import { useSyncStore } from '../src/features/sync/stores/syncStore';
import { opSubtitle, shortOpId } from '../src/features/sync/utils';
import type { NewQueuedOp, QueuedOp } from '../src/features/sync/types';
import { medicationApiMock } from '../src/features/medication/api/medicationApiMock';
import { healthApiMock } from '../src/features/health/api/healthApiMock';
import { todayApiMock } from '../src/features/home/api/todayApi';
import { todayDateString } from '../src/utils/dateTime';

const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => {
  try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); }
};
let seq = 0;
const op = (o: Partial<NewQueuedOp> = {}): NewQueuedOp => { seq += 1; return { id: `op-${seq}`, accountId: 'acc1', profileId: 'pr_1', kind: 'DOSE_CONFIRM', dedupeKey: `dose:occ-${seq}`, payload: { occurrenceId: `occ-${seq}`, request: { type: 'CONFIRM_TAKEN', expected_version: 1, reported_taken_at: 'x' } }, ...o }; };
const netErr = () => new ApiError(CLIENT_ERROR.network);
const rig = () => {
  const state = { offline: false, sent: [] as string[], behaviour: new Map<string, () => Promise<unknown>>(), clock: 0 };
  const svc = createSyncService({
    storage: createMemorySyncStorage(), isOffline: () => state.offline,
    now: () => new Date(Date.UTC(2026, 10, 20, 1, 0, state.clock++)),
    senders: {
      DOSE_CONFIRM: async (o: QueuedOp) => {
        state.sent.push(o.id);
        return state.behaviour.get(o.id)?.();
      },

      HEALTH_RECORD: async (o: QueuedOp) => {
        state.sent.push(o.id);
        return state.behaviour.get(o.id)?.();
      },

      CARE_COMPLETE: async (o: QueuedOp) => {
        state.sent.push(o.id);
        return state.behaviour.get(o.id)?.();
      },
    },
  });
  return { svc, state };
};

(async () => {
  await test('gửi ngay khi có mạng; offline hoặc lỗi mạng/timeout thì lưu trên máy; lỗi khác ném lại', async () => {
    const { svc, state } = rig(); let calls = 0;
    const ok = await svc.submit(op(), async () => { calls += 1; return 'R'; }); assert.deepEqual([ok.status, calls], ['SENT', 1]); assert.equal((await svc.list('acc1')).length, 0);
    const n1 = await svc.submit(op(), async () => { throw netErr(); }); assert.equal(n1.status, 'QUEUED'); assert.equal((n1 as any).op.uncertain, false);
    const n2 = await svc.submit(op(), async () => { throw new ApiError(CLIENT_ERROR.timeout); }); assert.equal((n2 as any).op.uncertain, true); // timeout: server có thể đã nhận
    await assert.rejects(svc.submit(op(), async () => { throw new ApiError('VALIDATION_FAILED', 422); }), (e: any) => e.code === 'VALIDATION_FAILED');
    assert.equal((await svc.list('acc1')).length, 2); // lỗi 422 không bị lưu
    state.offline = true; calls = 0;
    const off = await svc.submit(op(), async () => { calls += 1; }); assert.deepEqual([off.status, calls], ['QUEUED', 0]); // offline: không gọi server
  });

  await test('cùng ý định không tạo thao tác thứ hai; hàng đợi có giới hạn', async () => {
    const { svc } = rig();
    const a = await svc.enqueue(op({ id: 'k1', dedupeKey: 'dose:occ-A' })); const b = await svc.enqueue(op({ id: 'k2', dedupeKey: 'dose:occ-A' }));
    assert.equal(a.id, b.id); assert.equal((await svc.list('acc1')).length, 1);
    for (let i = 0; i < MAX_QUEUED_OPS - 1; i += 1) await svc.enqueue(op());
    await assert.rejects(svc.enqueue(op()), (e: unknown) => e instanceof QueueFullError);
  });

  await test('đồng bộ: gửi lần lượt theo thứ tự tạo, dùng op.id làm khóa, gửi xong thì gỡ', async () => {
    const { svc, state } = rig();
    await svc.enqueue(op({ id: 'a' })); await svc.enqueue(op({ id: 'b', kind: 'HEALTH_RECORD', payload: { request: {} as any } })); await svc.enqueue(op({ id: 'c' }));
    const r = await svc.syncNow('acc1'); assert.deepEqual(state.sent, ['a', 'b', 'c']); assert.deepEqual([r.sent, r.remaining, r.offline], [3, 0, false]);
    assert.deepEqual(await svc.syncNow('acc1'), { sent: 0, remaining: 0, conflicts: 0, failed: 0, offline: false, authRequired: false });
  });

  await test('mất mạng giữa chừng: dừng, giữ nguyên phần còn lại; gửi lại cùng khóa khi có mạng', async () => {
    const { svc, state } = rig();
    for (const id of ['a', 'b', 'c']) await svc.enqueue(op({ id }));
    state.behaviour.set('b', async () => { throw new ApiError(CLIENT_ERROR.timeout); });
    let r = await svc.syncNow('acc1'); assert.deepEqual(state.sent, ['a', 'b']); assert.deepEqual([r.sent, r.remaining, r.offline], [1, 2, true]);
    const left = await svc.list('acc1'); assert.deepEqual(left.map((o) => [o.id, o.status, o.attempts, o.uncertain]), [['b', 'QUEUED', 1, true], ['c', 'QUEUED', 0, false]]);
    state.behaviour.clear(); state.sent.length = 0; r = await svc.syncNow('acc1');
    assert.deepEqual(state.sent, ['b', 'c']); assert.equal(r.remaining, 0); // b gửi lại đúng mã b (Idempotency-Key không đổi)
    state.offline = true; await svc.enqueue(op({ id: 'd' })); r = await svc.syncNow('acc1'); assert.deepEqual([r.offline, r.remaining, r.sent], [true, 1, 0]);
  });

  await test('xung đột 409 không ghi đè: đánh dấu CONFLICT, các thao tác sau vẫn gửi; 4xx đánh dấu FAILED', async () => {
    const { svc, state } = rig();
    for (const id of ['a', 'b', 'c', 'd']) await svc.enqueue(op({ id }));
    state.behaviour.set('a', async () => { throw new ApiError('VERSION_CONFLICT', 409); });
    state.behaviour.set('c', async () => { throw new ApiError('ACCESS_DENIED', 403); });
    const r = await svc.syncNow('acc1'); assert.deepEqual([r.sent, r.conflicts, r.failed, r.remaining], [2, 1, 1, 2]);
    const left = await svc.list('acc1'); assert.deepEqual(left.map((o) => [o.id, o.status, o.errorCode]), [['a', 'CONFLICT', 'VERSION_CONFLICT'], ['c', 'FAILED', 'ACCESS_DENIED']]);
    state.sent.length = 0; await svc.syncNow('acc1'); assert.deepEqual(state.sent, []); // CONFLICT và FAILED không tự gửi lại
    assert.match(opSubtitle(left[0]), /Bản nguồn đã đổi/); assert.match(opSubtitle(left[1]), /từ chối/); assert.equal(shortOpId('abcd-ef12-3456'), 'ABCDEF12');
    await svc.remove('acc1', 'a'); assert.equal((await svc.list('acc1')).length, 1);
  });

  await test('lỗi máy chủ 5xx: dừng, thử lại nhiều lần rồi mới FAILED; 401 dừng và báo hết phiên', async () => {
    const { svc, state } = rig();
    await svc.enqueue(op({ id: 'a' })); await svc.enqueue(op({ id: 'b' }));
    state.behaviour.set('a', async () => { throw new ApiError('INTERNAL_ERROR', 500); });
    for (let i = 1; i < MAX_SERVER_ERROR_ATTEMPTS; i += 1) { const r = await svc.syncNow('acc1'); assert.deepEqual(state.sent.slice(-1), ['a']); assert.equal(r.failed, 0); }
    assert.ok(!state.sent.includes('b')); // lỗi máy chủ: không gửi dồn thao tác sau
    const r = await svc.syncNow('acc1'); assert.equal(r.failed, 1); assert.equal((await svc.list('acc1'))[0].status, 'FAILED');
    state.behaviour.set('b', async () => { throw new ApiError('AUTH_REQUIRED', 401); });
    assert.equal((await svc.syncNow('acc1')).authRequired, true); assert.equal((await svc.list('acc1')).find((o) => o.id === 'b')?.status, 'QUEUED');
  });

  await test('tách theo tài khoản: đồng bộ, xóa tài khoản này không đụng thao tác của tài khoản khác; đồng bộ đồng thời dùng chung một lần', async () => {
    const { svc, state } = rig();
    await svc.enqueue(op({ id: 'a1', accountId: 'acc1' })); await svc.enqueue(op({ id: 'b1', accountId: 'acc2' }));
    const [r1, r2] = await Promise.all([svc.syncNow('acc1'), svc.syncNow('acc1')]); assert.deepEqual(state.sent, ['a1']); assert.equal(r1, r2);
    assert.equal((await svc.list('acc2')).length, 1); assert.equal((await svc.list('acc1')).length, 0);
    await svc.enqueue(op({ id: 'a2', accountId: 'acc1' })); await svc.removeAll('acc1'); assert.equal((await svc.list('acc1')).length, 0); assert.equal((await svc.list('acc2')).length, 1);
  });

  await test('kết nối: apiClient cập nhật online/offline; giả lập offline; probe', async () => {
    const c = () => useConnectivityStore.getState();
    (globalThis as any).fetch = async () => { throw new TypeError('x'); };
    await assert.rejects(apiClient.get('/x')); assert.equal(c().online, false); assert.equal(c().isOffline(), true);
    (globalThis as any).fetch = async () => ({ status: 500, ok: false, headers: { get: () => null }, text: async () => '{}' });
    await assert.rejects(apiClient.get('/x')); assert.equal(c().online, true); // có phản hồi (kể cả lỗi HTTP) nghĩa là có mạng
    c().setSimulatedOffline(true); assert.equal(c().isOffline(), true); assert.equal(await c().probe(), false);
    c().setSimulatedOffline(false); assert.equal(await c().probe(), true); assert.equal(c().isOffline(), false);
  });

  await test('tích hợp (mock): ghi nhận thuốc và sức khỏe khi offline được lưu, đồng bộ rồi gỡ; gửi lại cùng khóa không ghi trùng', async () => {
    useAuthStore.getState().clearAuthState(); await t.clearTokens();
    await useAuthStore.getState().login({ email: 'demo@healmata.com', password: 'Demo@1234' }); assert.equal(useAuthStore.getState().authState, 'AUTHENTICATED');
    const u = useAuthStore.getState().currentUser!; const P = u.activeProfileId!; const today = todayDateString();
    await syncService.removeAll(u.accountId); await useSyncStore.getState().load();
    const occ = (await todayApiMock.getToday(P, today)).occurrences[0]; const d0 = await medicationApiMock.getDoseOccurrence(P, occ.occurrence_id);
    assert.equal(d0.status, 'NOT_REPORTED');
    useConnectivityStore.getState().setSimulatedOffline(true);
    const request = { type: 'CONFIRM_TAKEN' as const, expected_version: d0.version, reported_taken_at: `${today}T08:05:00+07:00` };
    const send = () => medicationApiMock.reportDoseEvent(P, occ.occurrence_id, request, 'k-dose-1');
    const q1 = await queuedWrite({ id: 'k-dose-1', profileId: P, kind: 'DOSE_CONFIRM', dedupeKey: `dose:${occ.occurrence_id}`, payload: { occurrenceId: occ.occurrence_id, request } }, send);
    const q1b = await queuedWrite({ id: 'k-dose-1', profileId: P, kind: 'DOSE_CONFIRM', dedupeKey: `dose:${occ.occurrence_id}`, payload: { occurrenceId: occ.occurrence_id, request } }, send); // bấm lại
    assert.equal(q1.status, 'QUEUED'); assert.equal(q1b.status, 'QUEUED'); assert.equal(useSyncStore.getState().ops.length, 1);
    assert.equal((await medicationApiMock.getDoseOccurrence(P, occ.occurrence_id)).status, 'NOT_REPORTED'); // server chưa nhận
    const rec = { kind: 'MEASUREMENT' as const, metric: 'BLOOD_PRESSURE' as const, value: '121 / 79', unit: 'mmHg', measured_at: `${today}T08:10:00+07:00`, source: 'SELF_ENTRY' as const };
    const before = (await healthApiMock.listRecords(P, today, today)).items.length;
    await queuedWrite({ id: 'k-health-1', profileId: P, kind: 'HEALTH_RECORD', dedupeKey: 'health:k-health-1', payload: { request: rec } }, () => healthApiMock.createRecord(P, rec, 'k-health-1'));
    assert.equal(useSyncStore.getState().ops.length, 2); assert.equal((await healthApiMock.listRecords(P, today, today)).items.length, before);
    // vẫn offline: đồng bộ dừng, dữ liệu giữ nguyên
    let r = await useSyncStore.getState().syncNow(); assert.deepEqual([r?.offline, r?.remaining], [true, 2]);
    // có mạng trở lại
    useConnectivityStore.getState().setSimulatedOffline(false);
    r = await useSyncStore.getState().syncNow(); assert.deepEqual([r?.sent, r?.remaining], [2, 0]); assert.equal(useSyncStore.getState().ops.length, 0);
    const d1 = await medicationApiMock.getDoseOccurrence(P, occ.occurrence_id); assert.equal(d1.status, 'CONFIRMED'); assert.equal(d1.events.length, 1); assert.equal(d1.current_event?.actor_name, u.fullName);
    assert.equal((await healthApiMock.listRecords(P, today, today)).items.length, before + 1);
    // gửi lại cùng khóa (ví dụ lần gửi trước timeout nhưng server đã nhận): không tạo bản ghi thứ hai
    await medicationApiMock.reportDoseEvent(P, occ.occurrence_id, request, 'k-dose-1'); await healthApiMock.createRecord(P, rec, 'k-health-1');
    assert.equal((await medicationApiMock.getDoseOccurrence(P, occ.occurrence_id)).events.length, 1); assert.equal((await healthApiMock.listRecords(P, today, today)).items.length, before + 1);
  });

  await test('tích hợp (mock): xung đột khi dữ liệu nguồn đã đổi; thao tác tài khoản khác không hiện; bỏ phần chưa gửi', async () => {
    const u = useAuthStore.getState().currentUser!; const P = u.activeProfileId!;
    // hôm nay đã có ghi nhận ở bước trước nên dùng lần dùng của hôm qua
    const today = new Date(Date.now() + 7 * 3600 * 1000 - 86400000).toISOString().slice(0, 10);
    const occ = (await todayApiMock.getToday(P, today)).occurrences[0]; const d0 = await medicationApiMock.getDoseOccurrence(P, occ.occurrence_id);
    useConnectivityStore.getState().setSimulatedOffline(true);
    const request = { type: 'CONFIRM_TAKEN' as const, expected_version: d0.version, reported_taken_at: `${today}T21:00:00+07:00` };
    await queuedWrite({ id: 'k-dose-2', profileId: P, kind: 'DOSE_CONFIRM', dedupeKey: `dose:${occ.occurrence_id}`, payload: { occurrenceId: occ.occurrence_id, request } }, () => medicationApiMock.reportDoseEvent(P, occ.occurrence_id, request, 'k-dose-2'));
    // trong lúc đó thiết bị khác đã xác nhận lần dùng này
    await medicationApiMock.reportDoseEvent(P, occ.occurrence_id, { ...request, reported_taken_at: `${today}T20:30:00+07:00` }, 'k-other-device');
    await syncService.enqueue({ id: 'k-foreign', accountId: 'acc_khac', profileId: 'pr_khac', kind: 'DOSE_CONFIRM', dedupeKey: 'dose:foreign', payload: { occurrenceId: 'x', request } });
    useConnectivityStore.getState().setSimulatedOffline(false);
    const r = await useSyncStore.getState().syncNow();
    assert.deepEqual([r?.sent, r?.conflicts, r?.remaining], [0, 1, 1]);
    const mine = useSyncStore.getState().ops; assert.deepEqual(mine.map((o) => [o.id, o.status]), [['k-dose-2', 'CONFLICT']]); // thao tác của tài khoản khác không hiện ở đây
    assert.equal((await medicationApiMock.getDoseOccurrence(P, occ.occurrence_id)).events.length, 1); // không ghi đè, không ghi thêm
    await useSyncStore.getState().discardAll();
    assert.equal(useSyncStore.getState().ops.length, 0); assert.equal((await syncService.list('acc_khac')).length, 1); // chỉ bỏ phần của tài khoản này
    await syncService.removeAll('acc_khac');
  });
  console.log(out.join('\n'));
})();
