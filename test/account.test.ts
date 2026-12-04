import './setup';
import assert from 'node:assert/strict';
import { ApiError } from '../src/services/apiClient';
import { useAuthStore } from '../src/features/auth/stores/authStore';
import { tokenStorageService as t } from '../src/features/auth/services/tokenStorageService';
import { accountApiMock, accountMock } from '../src/features/account/api/accountApiMock';
import { createExportStore } from '../src/features/account/stores/exportStore';
import { useDeletionRequestStore } from '../src/features/account/stores/deletionRequestStore';
import { requestAccountDeletion } from '../src/features/account/services/deletionService';
import { secureDeletionRequestStorage } from '../src/features/account/services/deletionRequestStorage';
import { buildExportSnapshot } from '../src/features/account/utils/exportBuilder';
import { MAX_EXPORT_DAYS, normalizeDeleteConfirmation, validateDeleteConfirmation, validateExportRange } from '../src/features/account/utils/exportValidators';
import { healthApiMock } from '../src/features/health/api/healthApiMock';
import { medicationApiMock } from '../src/features/medication/api/medicationApiMock';
import { todayApiMock } from '../src/features/home/api/todayApi';
import { syncService } from '../src/features/sync/services/syncService';
import { useSyncStore } from '../src/features/sync/stores/syncStore';
import { todayDateString } from '../src/utils/dateTime';
import type { ExportScope } from '../src/features/account/types';

const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => {
  try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); }
};
const today = todayDateString();
const addDays = (d: string, n: number) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const deps = {
  listSchedules: async (p: string) => (await medicationApiMock.listSchedules(p)).items,
  getDoseHistory: async (p: string, from: string, to: string) => (await medicationApiMock.getDoseHistory(p, from, to)).items,
  listRecords: async (p: string, from: string, to: string) => (await healthApiMock.listRecords(p, from, to)).items,
};

(async () => {
  await test('kiểm tra khoảng ngày xuất và chữ XOA', async () => {
    assert.equal(validateExportRange('2026-10-01', '2026-10-27'), null);
    assert.deepEqual(validateExportRange('2026-10-27', '2026-10-01'), { to: 'Khoảng ngày chưa hợp lệ.' });
    assert.deepEqual(validateExportRange('2026-13-01', '2026-10-01'), { from: 'Ngày không hợp lệ (YYYY-MM-DD)' }); assert.deepEqual(validateExportRange('', 'x'), { from: 'Ngày không hợp lệ (YYYY-MM-DD)', to: 'Ngày không hợp lệ (YYYY-MM-DD)' });
    assert.equal(validateExportRange('2026-01-01', addDays('2026-01-01', MAX_EXPORT_DAYS - 1)), null); assert.match(validateExportRange('2026-01-01', addDays('2026-01-01', MAX_EXPORT_DAYS))!.to!, /tối đa 366/);
    for (const ok of ['XOA', 'xoa', ' Xóa ', 'xóa']) assert.equal(validateDeleteConfirmation(ok), null, ok);
    for (const bad of ['', 'XOAA', 'delete', 'XO A']) assert.equal(validateDeleteConfirmation(bad), 'Hãy nhập đúng XOA để xác nhận.', bad);
    assert.equal(normalizeDeleteConfirmation('xóa'), 'XOA');
  });

  await test('dựng tệp xuất: theo loại dữ liệu, khoảng ngày, kèm dấu vết hiệu chỉnh và ghi chú dữ liệu chưa đồng bộ', async () => {
    const P = 'pr_test_mai'; const from = addDays(today, -6); const now = new Date('2026-11-20T02:00:00Z');
    const occ = (await todayApiMock.getToday(P, today)).occurrences[0];
    const d = await medicationApiMock.getDoseOccurrence(P, occ.occurrence_id);
    await medicationApiMock.reportDoseEvent(P, occ.occurrence_id, { type: 'CONFIRM_TAKEN', expected_version: d.version, reported_taken_at: `${today}T08:00:00+07:00` }, 'ex-1');
    await medicationApiMock.reportDoseEvent(P, occ.occurrence_id, { type: 'AMEND_TAKEN', expected_version: d.version + 1, reported_taken_at: `${today}T08:10:00+07:00`, reason: 'Sửa giờ' }, 'ex-2');
    const scope = (type: ExportScope['type']): ExportScope => ({ type, from, to: today });
    const all = await buildExportSnapshot(deps, { profileId: P, ownerName: 'Ngọc Mai', scope: scope('ALL'), now, pendingOps: 0 });
    assert.deepEqual([all.format, all.version, all.owner, all.cutoff, all.scope], ['healmata-export', 1, 'Ngọc Mai', '2026-11-20T02:00:00.000Z', 'ALL']); assert.deepEqual(all.range, { from, to: today });
    assert.ok(all.medicines!.length >= 1 && all.confirmations!.length >= 1 && all.health!.length >= 1);
    const conf = all.confirmations!.find((c) => c.occurrenceId === occ.occurrence_id)!; assert.deepEqual(conf.events.map((e) => e.type), ['CONFIRM_TAKEN', 'AMEND_TAKEN']); assert.equal(conf.events[1].reason, 'Sửa giờ'); // dấu vết giữ nguyên
    assert.ok(all.health!.every((h) => h.measured_at.slice(0, 10) >= from && h.measured_at.slice(0, 10) <= today));
    const med = await buildExportSnapshot(deps, { profileId: P, ownerName: 'Ngọc Mai', scope: scope('MEDICATION'), now, pendingOps: 0 }); assert.equal(med.health, undefined); assert.ok(med.medicines);
    const hl = await buildExportSnapshot(deps, { profileId: P, ownerName: 'Ngọc Mai', scope: scope('HEALTH'), now, pendingOps: 2 }); assert.equal(hl.medicines, undefined); assert.equal(hl.confirmations, undefined); assert.ok(hl.health);
    assert.match(hl.notes[1], /2 thao tác chỉ lưu trên máy/); assert.match(all.notes[1], /Không có thao tác nào/);
    // lịch kết thúc trước khoảng ngày thì không có trong tệp
    const far = await buildExportSnapshot({ ...deps, listSchedules: async () => [{ schedule_id: 's', profile_id: P, medication_name: 'Cũ', instructions: null, timezone: 'Asia/Ho_Chi_Minh', status: 'STOPPED', version: 2, effective_at: null, recurrence: { type: 'DAILY', local_times: ['08:00'], start_date: '2025-01-01', end_date: '2025-02-01' } }] }, { profileId: P, ownerName: 'x', scope: scope('MEDICATION'), now, pendingOps: 0 });
    assert.deepEqual(far.medicines, []);
    // khoảng không có dữ liệu sức khỏe: mảng rỗng, không lỗi
    const none = await buildExportSnapshot(deps, { profileId: 'pr_khong_co', ownerName: 'x', scope: { type: 'HEALTH', from: '2020-01-01', to: '2020-01-31' }, now, pendingOps: 0 }); assert.deepEqual(none.health, []);
  });

  await test('tạo yêu cầu xuất: PROCESSING rồi READY, chỉ chủ hồ sơ tải được, bỏ kết quả của lần cũ, lỗi thì thử lại', async () => {
    let ctx: { profileId: string; ownerName: string; pendingOps: number } | null = { profileId: 'p1', ownerName: 'Mai', pendingOps: 1 };
    const shared: { name: string; content: string }[] = []; let builds = 0; let failNext = false; const gates: (() => void)[] = [];
    const store = createExportStore({
      getContext: () => ctx, now: () => new Date('2026-11-20T02:00:00Z'), newId: () => `EXP-T${builds}`,
      share: async (name, content) => { shared.push({ name, content }); },
      build: async (i) => { builds += 1; await new Promise<void>((r) => gates.push(r)); if (failNext) { failNext = false; throw new Error('x'); } return { format: 'healmata-export', version: 1, owner: i.ownerName, cutoff: i.now.toISOString(), range: { from: i.scope.from, to: i.scope.to }, scope: i.scope.type, notes: [`pending ${i.pendingOps}`] }; },
    });
    const scope: ExportScope = { type: 'ALL', from: '2026-10-01', to: '2026-10-27' };
    assert.equal(await store.getState().download(), 'denied'); // chưa có yêu cầu
    const job = await store.getState().start(scope); assert.deepEqual([job?.status, job?.id], ['PROCESSING', 'EXP-T0']);
    assert.equal(await store.getState().download(), 'error'); // chưa sẵn sàng
    gates.shift()!(); await store.getState().settled(); const ready = store.getState().job!; assert.equal(ready.status, 'READY'); assert.equal(ready.snapshot?.notes[0], 'pending 1');
    assert.equal(await store.getState().download(), 'ok'); assert.equal(shared[0].name, 'HealMata-du-lieu-2026-11-20.json'); assert.equal(JSON.parse(shared[0].content).owner, 'Mai');
    // tạo yêu cầu khác trong lúc yêu cầu cũ còn chạy: kết quả cũ không ghi đè
    await store.getState().start(scope); await store.getState().start({ ...scope, type: 'HEALTH' });
    gates.shift()!(); await new Promise((r) => setTimeout(r, 0)); assert.equal(store.getState().job?.status, 'PROCESSING'); // lần cũ xong sau cùng yêu cầu mới: kết quả bị bỏ
    gates.shift()!(); await store.getState().settled(); assert.equal(store.getState().job?.status, 'READY'); assert.equal(store.getState().job?.scope.type, 'HEALTH');
    // lỗi rồi thử lại
    failNext = true; await store.getState().retry(); gates.shift()!(); await store.getState().settled(); assert.equal(store.getState().job?.status, 'FAILED'); assert.match(store.getState().job!.error!, /Chưa tạo được/);
    await store.getState().retry(); gates.shift()!(); await store.getState().settled(); assert.equal(store.getState().job?.status, 'READY');
    // hồ sơ được chia sẻ hoặc đã đăng xuất: không tạo, không tải
    ctx = null; assert.equal(await store.getState().start(scope), null); assert.equal(await store.getState().download(), 'denied');
    store.getState().clear(); assert.equal(store.getState().job, null);
  });

  await test('API xóa tài khoản (mock): cần đúng XOA, cùng khóa không tạo yêu cầu thứ hai, tiến độ theo từng kho', async () => {
    accountMock.reset();
    await assert.rejects(accountApiMock.requestDeletion({ confirmation: 'abc' as any }, 'd-0'), (e: any) => e.code === 'VALIDATION_FAILED' && e.httpStatus === 422);
    const a = await accountApiMock.requestDeletion({ confirmation: 'XOA' }, 'd-1'); const b = await accountApiMock.requestDeletion({ confirmation: 'XOA' }, 'd-1');
    assert.deepEqual([a.request_id, a.status, b.request_id], ['DEL-001', 'PROCESSING', 'DEL-001']); assert.deepEqual(a.stores, { profile: false, health: false, files: false });
    const c = await accountApiMock.requestDeletion({ confirmation: 'XOA' }, 'd-2'); assert.equal(c.request_id, 'DEL-002');
    let s = await accountApiMock.getDeletion('DEL-001'); assert.deepEqual([s.status, s.stores.profile, s.stores.health], ['PROCESSING', true, false]);
    s = await accountApiMock.getDeletion('DEL-001'); s = await accountApiMock.getDeletion('DEL-001'); assert.deepEqual([s.status, s.stores.files], ['COMPLETE', true]);
    assert.equal((await accountApiMock.getDeletion('DEL-001')).status, 'COMPLETE');
    await assert.rejects(accountApiMock.getDeletion('DEL-999'), (e: any) => e.httpStatus === 404);
  });

  await test('xóa tài khoản: server tiếp nhận mới dọn máy (đăng xuất, bỏ thao tác chờ, nhớ mã yêu cầu); lỗi thì không đổi gì', async () => {
    accountMock.reset(); await secureDeletionRequestStorage.clear(); useDeletionRequestStore.setState({ request: null, status: null, justRequested: false });
    useAuthStore.getState().clearAuthState(); await t.clearTokens();
    await useAuthStore.getState().login({ email: 'demo@healmata.com', password: 'Demo@1234' }); assert.equal(useAuthStore.getState().authState, 'AUTHENTICATED');
    const u = useAuthStore.getState().currentUser!;
    await syncService.enqueue({ id: 'q-del', accountId: u.accountId, profileId: u.activeProfileId!, kind: 'DOSE_CONFIRM', dedupeKey: 'dose:del', payload: { occurrenceId: 'x', request: { type: 'CONFIRM_TAKEN', expected_version: 1, reported_taken_at: 'x' } } });
    await syncService.enqueue({ id: 'q-other', accountId: 'acc_khac', profileId: 'p', kind: 'DOSE_CONFIRM', dedupeKey: 'dose:other', payload: { occurrenceId: 'x', request: { type: 'CONFIRM_TAKEN', expected_version: 1, reported_taken_at: 'x' } } });
    await useSyncStore.getState().load(); assert.equal(useSyncStore.getState().ops.length, 1);
    // gửi lỗi: giữ nguyên đăng nhập, thao tác chờ, không có mã yêu cầu
    const realRequest = accountApiMock.requestDeletion; accountApiMock.requestDeletion = async () => { throw new ApiError('NETWORK_ERROR'); };
    await assert.rejects(requestAccountDeletion('del-key-1')); accountApiMock.requestDeletion = realRequest;
    assert.equal(useAuthStore.getState().authState, 'AUTHENTICATED'); assert.equal((await syncService.list(u.accountId)).length, 1); assert.equal(await secureDeletionRequestStorage.load(), null);
    // gửi thành công (gửi lại cùng khóa an toàn)
    const dto = await requestAccountDeletion('del-key-1');
    assert.equal(dto.request_id, 'DEL-001'); assert.equal(useAuthStore.getState().authState, 'UNAUTHENTICATED'); assert.equal(useAuthStore.getState().currentUser, null);
    assert.equal((await syncService.list(u.accountId)).length, 0); assert.equal((await syncService.list('acc_khac')).length, 1); // chỉ bỏ phần của tài khoản này
    assert.deepEqual(await secureDeletionRequestStorage.load(), { requestId: 'DEL-001', receivedAt: dto.received_at });
    const st = useDeletionRequestStore.getState(); assert.equal(st.justRequested, true); assert.equal(st.request?.requestId, 'DEL-001');
    // theo dõi sau khi phiên bị khóa: không cần đăng nhập
    await st.poll(); assert.deepEqual(useDeletionRequestStore.getState().status?.stores, { profile: true, health: false, files: false });
    await useDeletionRequestStore.getState().poll(); await useDeletionRequestStore.getState().poll(); assert.equal(useDeletionRequestStore.getState().status?.status, 'COMPLETE');
    // mở lại app: nhớ được mã yêu cầu; ẩn thông báo thì xóa
    useDeletionRequestStore.setState({ request: null, status: null }); await useDeletionRequestStore.getState().load(); assert.equal(useDeletionRequestStore.getState().request?.requestId, 'DEL-001');
    await useDeletionRequestStore.getState().dismiss(); assert.equal(await secureDeletionRequestStorage.load(), null); assert.equal(useDeletionRequestStore.getState().request, null);
    await syncService.removeAll('acc_khac');
  });
  console.log(out.join('\n'));
})();
