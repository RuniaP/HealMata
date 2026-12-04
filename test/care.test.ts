import './setup';
import assert from 'node:assert/strict';
import { setActorId, setActorName } from '../src/utils/actorContext';
import { useAuthStore } from '../src/features/auth/stores/authStore';
import { tokenStorageService as tok } from '../src/features/auth/services/tokenStorageService';
import { useConnectivityStore } from '../src/services/connectivity';
import { queuedWrite } from '../src/features/sync/services/queuedWrite';
import { syncService } from '../src/features/sync/services/syncService';
import { useSyncStore } from '../src/features/sync/stores/syncStore';
import { careApiMock, careMock } from '../src/features/care/api/careApiMock';
import { simulateCare } from '../src/features/care/api/devTools';
import { familyApiMock } from '../src/features/family/api/familyApiMock';
import { simulateOwnerConfirmed, simulateRecipientAccepted } from '../src/features/family/api/devTools';
import { familyMock } from '../src/features/family/api/mockDb';
import { can, taskInfoRows, taskSubtitle, CARE_STATUS_LABEL } from '../src/features/care/utils/careMeta';
import { parseCareDue, validateCareDue, validateCareNote, validateCareTitle, validateHandoffRecipient } from '../src/features/care/utils/careValidators';

const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => {
  try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); }
};
const P = 'pr_test_mai'; const H = 'pr_hoa';
let k = 0; const key = () => `care-${++k}`;
const rejects = (p: Promise<unknown>, code: string) => assert.rejects(p, (e: any) => e.code === code, code);
const sc = (o: Record<string, boolean> = {}) => ({ schedule: true, medicine: true, health: true, write: false, edit: false, ...o });

(async () => {
  setActorId('acc_me'); setActorName('Mai');

  await test('kiểm tra đầu vào: tên việc, nội dung, thời hạn (múi giờ hồ sơ, không quá khứ), người nhận bàn giao', async () => {
    assert.equal(validateCareTitle(' '), 'Vui lòng nhập tên việc'); assert.equal(validateCareTitle('x'.repeat(101)), 'Tên việc quá dài'); assert.equal(validateCareTitle('Gọi mẹ'), null);
    assert.equal(validateCareNote('x'.repeat(501)), 'Nội dung quá dài');
    const now = new Date('2026-11-20T02:00:00Z'); const tz = 'Asia/Ho_Chi_Minh';
    assert.equal(validateCareDue('', tz, now), null); assert.equal(validateCareDue('2026-11-21 09:00', tz, now), null);
    assert.match(validateCareDue('21/11/2026', tz, now)!, /không hợp lệ/); assert.equal(validateCareDue('2026-02-30 09:00', tz, now), 'Ngày không hợp lệ');
    assert.equal(validateCareDue('2026-11-20 08:00', tz, now), 'Thời hạn không được ở quá khứ'); // 08:00 giờ VN = 01:00Z, đã qua
    assert.equal(parseCareDue('2026-11-21 09:00', tz), '2026-11-21T09:00:00+07:00'); assert.equal(parseCareDue('', tz), null);
    assert.equal(validateHandoffRecipient('x', [{ id: 'y' }]), 'Chọn người khác còn đủ quyền nhận việc.'); assert.equal(validateHandoffRecipient('y', [{ id: 'y' }]), null);
  });

  await test('tạo việc: chỉ chủ hồ sơ, chỉ mời người đang được chia sẻ, kiểm tra dữ liệu, cùng khóa không tạo hai việc', async () => {
    careMock.reset();
    const cands = (await careApiMock.listCandidates(P)).items; assert.deepEqual(cands, [{ id: 'grant:gr_minh', name: 'Minh' }]);
    const body = { title: 'Gọi hỏi thăm mẹ', note: 'Hỏi mẹ cần gì', due_at: '2026-11-21T09:00:00+07:00', invitee_id: 'grant:gr_minh' };
    await rejects(careApiMock.createTask(P, { ...body, title: ' ' }, key()), 'VALIDATION_FAILED');
    await rejects(careApiMock.createTask(P, { ...body, invitee_id: 'grant:khong_co' }, key()), 'ACCESS_DENIED'); // không phải người được chia sẻ
    await rejects(careApiMock.createTask(H, { ...body, invitee_id: '@me' }, key()), 'ACCESS_DENIED'); // hồ sơ được chia sẻ cho mình: không tạo được
    const a = await careApiMock.createTask(P, body, 'c-1'); const b = await careApiMock.createTask(P, body, 'c-1');
    assert.equal(a.task_id, b.task_id); assert.equal((await careApiMock.listTasks(P)).items.length, 1);
    assert.deepEqual([a.status, a.version, a.my_role, a.owner.name, a.invited?.name, a.assignee], ['PENDING_ACCEPT', 1, 'OWNER', 'Mai', 'Minh', null]);
    assert.deepEqual(a.allowed_actions, ['CANCEL']); // chủ chưa nhận hộ được, chỉ hủy được
    assert.equal(a.history[0].text, 'Mai tạo việc và mời Minh'); assert.equal(CARE_STATUS_LABEL[a.status], 'Chờ nhận'); assert.equal(taskSubtitle(a), 'Đã mời Minh · Chưa nhận');
    assert.deepEqual(taskInfoRows(a).map((r) => r[1]), ['Ngọc Mai', 'Chưa có', 'Minh', '21/11/2026 · 09:00', 'Không có yêu cầu chờ']);
  });

  await test('nhận việc, bàn giao, hoàn tất: chỉ đúng người, đúng trạng thái, đúng phiên bản; mỗi bước ghi vào lịch sử', async () => {
    careMock.reset(); familyMock.grants.push({ grant_id: 'gr_lan', profile_id: P, profile_name: 'Ngọc Mai', direction: 'OUTGOING', counterpart_name: 'Lan', relation: null, scopes: sc(), status: 'ACTIVE', version: 1, activated_at: 'x' });
    const t0 = await careApiMock.createTask(P, { title: 'Đưa mẹ đi khám', note: '', due_at: null, invitee_id: 'grant:gr_minh' }, key());
    // người không liên quan hoặc chủ hồ sơ không nhận hộ được
    await rejects(careApiMock.acceptTask(P, t0.task_id, { expected_version: 1 }, key()), 'ACCESS_DENIED');
    await rejects(careApiMock.completeTask(P, t0.task_id, { expected_version: 1 }, key()), 'ACCESS_DENIED');
    // Minh từ chối rồi nhận lại không được; chỉ mời lại bằng phân công lại
    simulateCare.inviteeAccepts(P, t0.task_id);
    let t = await careApiMock.getTask(P, t0.task_id); assert.deepEqual([t.status, t.version, t.assignee?.name], ['ACCEPTED', 2, 'Minh']);
    assert.deepEqual(t.allowed_actions, ['CANCEL']); assert.equal(t.history.at(-1)!.text, 'Minh nhận việc');
    // Minh gửi bàn giao cho Lan; trong lúc chờ Minh vẫn là người hiện hành
    const sendAsMinh = (rid: string, v: number, key2: string) => { simulateCare; return (require('../src/features/care/api/careApiMock') as typeof import('../src/features/care/api/careApiMock')).performAs(P, t0.task_id, { id: 'grant:gr_minh', name: 'Minh' }, 'handoff', { expected_version: v, recipient_id: rid, note: 'Nhờ Lan tiếp tục' }, key2); };
    assert.throws(() => sendAsMinh('grant:gr_minh', 2, key()), (e: any) => e.code === 'ACCESS_DENIED'); // không bàn giao cho chính mình
    assert.throws(() => sendAsMinh('grant:khong_co', 2, key()), (e: any) => e.code === 'ACCESS_DENIED'); // người không đủ quyền
    assert.throws(() => sendAsMinh('grant:gr_lan', 1, key()), (e: any) => e.code === 'VERSION_CONFLICT'); // phiên bản cũ
    t = sendAsMinh('grant:gr_lan', 2, 'h-1'); assert.deepEqual([t.version, t.handoff?.recipient.name, t.assignee?.name], [3, 'Lan', 'Minh']);
    assert.equal(sendAsMinh('grant:gr_lan', 2, 'h-1').version, 3); // gửi lại cùng khóa: cùng kết quả
    assert.throws(() => sendAsMinh('grant:gr_lan', 3, key()), (e: any) => e.code === 'RESOURCE_STATE_CONFLICT'); // đã có yêu cầu chờ
    assert.equal(taskInfoRows(await careApiMock.getTask(P, t0.task_id))[4][1], 'Chờ Lan phản hồi');
    // Lan chấp nhận: người hiện hành đổi từ Minh sang Lan
    simulateCare.recipientAcceptsHandoff(P, t0.task_id);
    t = await careApiMock.getTask(P, t0.task_id); assert.deepEqual([t.assignee?.name, t.handoff, t.version], ['Lan', null, 4]); assert.equal(t.history.at(-1)!.text, 'Lan chấp nhận bàn giao từ Minh');
    // Lan hoàn tất; sau đó mọi lệnh đều bị chặn
    simulateCare.assigneeCompletes(P, t0.task_id);
    t = await careApiMock.getTask(P, t0.task_id); assert.deepEqual([t.status, t.allowed_actions], ['COMPLETED', []]);
    await rejects(careApiMock.cancelTask(P, t0.task_id, { expected_version: t.version }, key()), 'RESOURCE_STATE_CONFLICT');
    assert.deepEqual(t.history.map((h) => h.text), ['Mai tạo việc và mời Minh', 'Minh nhận việc', 'Minh mời Lan nhận bàn giao', 'Lan chấp nhận bàn giao từ Minh', 'Lan hoàn tất việc']);
  });

  await test('từ chối nhận việc và từ chối bàn giao; chủ hồ sơ phân công lại hoặc hủy việc', async () => {
    careMock.reset();
    const t0 = await careApiMock.createTask(P, { title: 'Nhắc uống thuốc', note: '', due_at: null, invitee_id: 'grant:gr_minh' }, key());
    simulateCare.inviteeDeclines(P, t0.task_id);
    let t = await careApiMock.getTask(P, t0.task_id); assert.equal(t.status, 'NEEDS_REASSIGN'); assert.equal(taskSubtitle(t), 'Cần chọn lại người đủ quyền');
    assert.deepEqual(t.allowed_actions, ['REASSIGN', 'CANCEL']); assert.equal(taskInfoRows(t)[1][1], 'Chờ phân công lại');
    await rejects(careApiMock.reassignTask(P, t0.task_id, { expected_version: t.version, invitee_id: 'grant:khong_co' }, key()), 'ACCESS_DENIED');
    await rejects(careApiMock.reassignTask(P, t0.task_id, { expected_version: 1, invitee_id: 'grant:gr_minh' }, key()), 'VERSION_CONFLICT');
    t = await careApiMock.reassignTask(P, t0.task_id, { expected_version: t.version, invitee_id: 'grant:gr_minh' }, 'r-1');
    assert.deepEqual([t.status, t.invited?.name, t.assignee], ['PENDING_ACCEPT', 'Minh', null]); assert.equal(t.history.at(-1)!.text, 'Mai phân công lại, mời Minh');
    simulateCare.inviteeAccepts(P, t0.task_id); t = await careApiMock.getTask(P, t0.task_id);
    familyMock.grants.push({ grant_id: 'gr_lan2', profile_id: P, profile_name: 'Ngọc Mai', direction: 'OUTGOING', counterpart_name: 'Lan', relation: null, scopes: sc(), status: 'ACTIVE', version: 1, activated_at: 'x' });
    const { performAs } = await import('../src/features/care/api/careApiMock');
    t = performAs(P, t0.task_id, { id: 'grant:gr_minh', name: 'Minh' }, 'handoff', { expected_version: t.version, recipient_id: 'grant:gr_lan2', note: '' }, key());
    simulateCare.recipientDeclinesHandoff(P, t0.task_id); t = await careApiMock.getTask(P, t0.task_id);
    assert.deepEqual([t.handoff, t.assignee?.name, t.status], [null, 'Minh', 'ACCEPTED']); assert.equal(t.history.at(-1)!.text, 'Lan từ chối bàn giao; Minh vẫn hiện hành');
    t = await careApiMock.cancelTask(P, t0.task_id, { expected_version: t.version }, key()); assert.deepEqual([t.status, t.allowed_actions], ['CANCELLED', []]); assert.equal(t.history.at(-1)!.text, 'Mai hủy việc');
  });

  await test('hồ sơ được chia sẻ cho mình: mình là người được mời, nhận việc và hoàn tất; người khác không làm hộ được', async () => {
    careMock.reset();
    // mình chưa có quyền (grant) với Dì Hoa: không nhận được việc
    await rejects(careApiMock.acceptTask(H, 'task_hoa_1', { expected_version: 1 }, key()), 'ACCESS_DENIED');
    await familyApiMock.acceptInvitation('inv_hoa', key()); simulateOwnerConfirmed('inv_hoa');
    let t = await careApiMock.getTask(H, 'task_hoa_1'); assert.deepEqual([t.my_role, t.allowed_actions, t.owner.name, t.invited?.name], ['INVITEE', ['ACCEPT', 'DECLINE'], 'Dì Hoa', 'Mai']);
    assert.deepEqual((await careApiMock.listCandidates(H)).items.map((c) => c.name), ['Mai', 'Chị Lan']);
    t = await careApiMock.acceptTask(H, 'task_hoa_1', { expected_version: 1 }, 'a-1'); assert.deepEqual([t.status, t.my_role, t.allowed_actions], ['ACCEPTED', 'ASSIGNEE', ['COMPLETE', 'REQUEST_HANDOFF']]);
    await rejects(careApiMock.cancelTask(H, 'task_hoa_1', { expected_version: t.version }, key()), 'ACCESS_DENIED'); // không phải chủ hồ sơ
    t = await careApiMock.requestHandoff(H, 'task_hoa_1', { expected_version: t.version, recipient_id: 'grant:gr_lan_hoa', note: 'Nhờ chị Lan' }, key());
    assert.equal(t.handoff?.recipient.name, 'Chị Lan'); assert.deepEqual(t.allowed_actions, ['COMPLETE']); // đã có yêu cầu chờ: không gửi thêm
    simulateCare.recipientAcceptsHandoff(H, 'task_hoa_1'); t = await careApiMock.getTask(H, 'task_hoa_1');
    assert.deepEqual([t.assignee?.name, t.my_role, t.allowed_actions], ['Chị Lan', 'VIEWER', []]); // mình không còn là người hiện hành
    await rejects(careApiMock.completeTask(H, 'task_hoa_1', { expected_version: t.version }, key()), 'ACCESS_DENIED');
  });

  await test('quyền kết thúc: việc của người đó cần phân công lại, yêu cầu bàn giao bị hủy', async () => {
    careMock.reset(); familyMock.grants = familyMock.grants.filter((g) => g.grant_id === 'gr_minh' || g.grant_id === 'gr_in_inv_hoa');
    const minh = familyMock.grants.find((g) => g.grant_id === 'gr_minh')!; minh.status = 'ACTIVE'; minh.version = 1;
    const t0 = await careApiMock.createTask(P, { title: 'Chở mẹ đi chợ', note: '', due_at: null, invitee_id: 'grant:gr_minh' }, key()); simulateCare.inviteeAccepts(P, t0.task_id);
    await familyApiMock.revokeGrant('gr_minh', { expected_version: minh.version }, key()); // chủ hồ sơ ngừng chia sẻ cho Minh
    const t = await careApiMock.getTask(P, t0.task_id); assert.deepEqual([t.status, t.handoff], ['NEEDS_REASSIGN', null]); assert.match(t.history.at(-1)!.text, /Quyền của Minh đã kết thúc/);
    assert.deepEqual((await careApiMock.listCandidates(P)).items, []); // không còn ai đủ quyền
    await rejects(careApiMock.reassignTask(P, t0.task_id, { expected_version: t.version, invitee_id: 'grant:gr_minh' }, key()), 'ACCESS_DENIED');
    assert.ok(can(t, 'REASSIGN') && can(t, 'CANCEL'));
  });
  await test('hoàn tất việc khi offline: lưu trên máy, đồng bộ sau; việc đổi phiên bản trong lúc đó thì thành xung đột, không ghi đè', async () => {
    careMock.reset(); familyMock.grants = familyMock.grants.filter((g) => g.grant_id === 'gr_minh');
    useAuthStore.getState().clearAuthState(); await tok.clearTokens();
    await useAuthStore.getState().login({ email: 'demo@healmata.com', password: 'Demo@1234' }); assert.equal(useAuthStore.getState().authState, 'AUTHENTICATED');
    const u = useAuthStore.getState().currentUser!; await syncService.removeAll(u.accountId); await useSyncStore.getState().load();
    familyMock.grants.push({ grant_id: 'gr_in_inv_hoa', profile_id: H, profile_name: 'Dì Hoa', direction: 'INCOMING', counterpart_name: 'Dì Hoa', relation: null, scopes: sc({ write: true }), status: 'ACTIVE', version: 1, activated_at: 'x' }); // mình đang được Dì Hoa chia sẻ
    let t = await careApiMock.acceptTask(H, 'task_hoa_1', { expected_version: 1 }, key()); assert.equal(t.status, 'ACCEPTED');
    const complete = (task: typeof t, k: string) => queuedWrite({ id: k, profileId: H, kind: 'CARE_COMPLETE', dedupeKey: `care-complete:${task.task_id}`, payload: { taskId: task.task_id, expectedVersion: task.version } }, () => careApiMock.completeTask(H, task.task_id, { expected_version: task.version }, k));
    useConnectivityStore.getState().setSimulatedOffline(true);
    const q = await complete(t, 'cc-1'); assert.equal(q.status, 'QUEUED'); assert.equal((await complete(t, 'cc-1')).status, 'QUEUED'); assert.equal(useSyncStore.getState().ops.length, 1); // bấm lại không tạo hai thao tác
    assert.equal((await careApiMock.getTask(H, t.task_id)).status, 'ACCEPTED'); // server chưa nhận
    useConnectivityStore.getState().setSimulatedOffline(false);
    let r = await useSyncStore.getState().syncNow(); assert.deepEqual([r?.sent, r?.remaining], [1, 0]);
    t = await careApiMock.getTask(H, t.task_id); assert.deepEqual([t.status, t.history.at(-1)!.text], ['COMPLETED', `${u.fullName} hoàn tất việc`]);
    await careApiMock.completeTask(H, t.task_id, { expected_version: 99 }, 'cc-1'); // gửi lại cùng khóa (lần trước timeout nhưng server đã nhận): không ghi thêm
    assert.equal((await careApiMock.getTask(H, t.task_id)).history.filter((h) => h.text.includes('hoàn tất')).length, 1);

    // xung đột: việc mới, chuẩn bị hoàn tất offline, trong lúc đó yêu cầu bàn giao làm đổi phiên bản
    careMock.tasks.unshift({ task_id: 'task_hoa_2', profile_id: H, profile_name: 'Dì Hoa', title: 'Đưa Dì đi khám', note: '', due_at: null, status: 'ACCEPTED', version: 5, owner: { id: 'owner:pr_hoa', name: 'Dì Hoa' }, assignee: { id: '@me', name: 'Mai' }, invited: { id: '@me', name: 'Mai' }, handoff: null, history: [], timezone: 'Asia/Ho_Chi_Minh' });
    const t2 = await careApiMock.getTask(H, 'task_hoa_2');
    useConnectivityStore.getState().setSimulatedOffline(true); await complete(t2, 'cc-2');
    await careApiMock.requestHandoff(H, 'task_hoa_2', { expected_version: 5, recipient_id: 'grant:gr_lan_hoa', note: '' }, key()); // phiên bản 5 → 6
    useConnectivityStore.getState().setSimulatedOffline(false);
    r = await useSyncStore.getState().syncNow(); assert.deepEqual([r?.sent, r?.conflicts, r?.remaining], [0, 1, 1]);
    assert.deepEqual(useSyncStore.getState().ops.map((o) => [o.kind, o.status, o.errorCode]), [['CARE_COMPLETE', 'CONFLICT', 'VERSION_CONFLICT']]);
    const after = await careApiMock.getTask(H, 'task_hoa_2'); assert.deepEqual([after.status, after.handoff?.recipient.name], ['ACCEPTED', 'Chị Lan']); // không ghi đè
    await useSyncStore.getState().discardAll();
  });
  console.log(out.join('\n'));
})();
