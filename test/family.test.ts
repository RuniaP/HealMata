import './setup';
import assert from 'node:assert/strict';
import { familyApi } from '../src/features/family/api/familyApi';
import { familyApiMock } from '../src/features/family/api/familyApiMock';
import { simulateOwnerConfirmed, simulateRecipientAccepted } from '../src/features/family/api/devTools';
import { familyService } from '../src/features/family/services/familyService';
import * as U from '../src/features/family/utils';
import { ApiError } from '../src/services/apiClient';
import { tokenStorageService as t } from '../src/features/auth/services/tokenStorageService';

const api = familyApiMock; const P = 'pr_test_mai';
const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => { try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); } };
const fail = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e as ApiError; } throw new Error('không ném lỗi'); };
const scopes = (o: any = {}) => ({ schedule: true, medicine: true, health: true, write: false, edit: false, ...o });

(async () => {
  await test('tổng quan: chiều đi và chiều đến tách riêng; hồ sơ khác trống', async () => {
    const o = await familyService.getOverview(P);
    assert.equal(o.outgoingGrants.length, 1); assert.equal(o.outgoingGrants[0].counterpart_name, 'Minh'); assert.equal(o.outgoingGrants[0].direction, 'OUTGOING');
    assert.equal(o.incomingInvitations.length, 1); assert.equal(o.incomingInvitations[0].counterpart_name, 'Dì Hoa'); assert.equal(o.incomingGrants.length, 0);
    const other = await familyService.getOverview('pr_test_lan'); assert.equal(other.outgoingGrants.length, 0); assert.equal(other.outgoingInvitations.length, 0);
  });
  await test('lời mời chưa active thì chưa mở dữ liệu; xác nhận sau khi người nhận nhận lời', async () => {
    const key = 'fk-1'; const body = { recipient_name: 'Bác Sơn', recipient_email: 'son@example.com', scopes: scopes({ write: true }) };
    const a = await api.createInvitation(P, body, key); const b = await api.createInvitation(P, body, key);
    assert.equal(a.invitation_id, b.invitation_id); assert.equal(a.status, 'PENDING'); assert.match(a.code!, /^HM-/); assert.equal(a.counterpart_email_masked, 's***@example.com');
    assert.equal((await api.listOutgoingInvitations(P)).items.filter((i) => i.counterpart_name === 'Bác Sơn').length, 1);
    assert.equal((await api.listOutgoingGrants(P)).items.some((g) => g.counterpart_name === 'Bác Sơn'), false);
    assert.equal((await fail(api.confirmInvitation(a.invitation_id, 'fk-c0'))).code, 'RESOURCE_STATE_CONFLICT'); // chưa nhận lời
    simulateRecipientAccepted(a.invitation_id);
    assert.equal((await api.getInvitation(a.invitation_id)).status, 'ACCEPTED');
    assert.equal((await api.listOutgoingGrants(P)).items.some((g) => g.counterpart_name === 'Bác Sơn'), false); // nhận lời vẫn chưa mở dữ liệu
    const g = await api.confirmInvitation(a.invitation_id, 'fk-c1'); assert.equal(g.status, 'ACTIVE'); assert.deepEqual(g.scopes, scopes({ write: true }));
    assert.equal((await api.getInvitation(a.invitation_id)).status, 'COMPLETED'); assert.ok((await api.listOutgoingGrants(P)).items.some((x) => x.grant_id === g.grant_id));
    assert.equal((await fail(api.cancelInvitation(a.invitation_id, 'fk-c2'))).code, 'RESOURCE_STATE_CONFLICT');
  });
  await test('Flow 05: không mời chính mình; không tạo trùng lời mời đang mở; thông báo lỗi tiếng Việt', async () => {
    assert.equal(U.validateNotSelf(' Mai@Example.com ', 'mai@example.com'), 'Bạn không thể mời chính mình.');
    assert.equal(U.validateNotSelf('con@example.com', 'mai@example.com'), null); assert.equal(U.validateNotSelf('a@b.com', null), null);
    const body = { recipient_name: 'Chú Tư', recipient_email: 'tu@example.com', scopes: scopes() };
    const a = await api.createInvitation(P, body, 'fk5-d1');
    const dup = await fail(api.createInvitation(P, { ...body, recipient_email: 'TU@example.com' }, 'fk5-d2')); assert.equal(dup.code, 'INVITATION_ALREADY_EXISTS'); assert.equal(dup.httpStatus, 409);
    assert.equal(U.toFamilyErrorMessage(dup, true), 'Bạn đã có lời mời đang chờ cho email này. Hãy hủy lời mời cũ nếu muốn tạo lại.');
    assert.equal(U.toFamilyErrorMessage(new ApiError('SELF_INVITATION', 422), true), 'Bạn không thể mời chính mình.');
    assert.equal(U.toFamilyErrorMessage(new ApiError('ACCESS_DENIED', 403)), 'Thao tác thuộc tài khoản khác hoặc bạn không còn quyền. Hãy đăng nhập đúng tài khoản để tiếp tục.');
    assert.ok(U.toFamilyErrorMessage(new ApiError('NETWORK_ERROR'), true).length > 0);
    await api.cancelInvitation(a.invitation_id, 'fk5-d3'); // hủy rồi thì mời lại được
    assert.equal((await api.createInvitation(P, { ...body, recipient_email: 'tu@example.com' }, 'fk5-d4')).status, 'PENDING');
    // người khác trên cùng hồ sơ, hoặc cùng email trên hồ sơ khác: không bị chặn
    assert.equal((await api.createInvitation(P, { ...body, recipient_email: 'khac@example.com' }, 'fk5-d5')).status, 'PENDING');
    assert.equal((await api.createInvitation('pr_test_lan', body, 'fk5-d6')).status, 'PENDING');
  });
  await test('nhận nhầm: từ chối xác nhận; hủy lời mời đang chờ', async () => {
    const a = await api.createInvitation(P, { recipient_name: 'Người lạ', recipient_email: 'x@y.com', scopes: scopes() }, 'fk-2'); simulateRecipientAccepted(a.invitation_id);
    assert.equal((await api.rejectInvitation(a.invitation_id, 'fk-r1')).status, 'REJECTED');
    const b = await api.createInvitation(P, { recipient_name: 'Cô Mai', recipient_email: 'm@y.com', scopes: scopes() }, 'fk-3');
    assert.equal((await api.cancelInvitation(b.invitation_id, 'fk-d1')).status, 'CANCELLED');
    assert.equal((await api.listOutgoingInvitations(P)).items.some((i) => ['Người lạ', 'Cô Mai'].includes(i.counterpart_name)), false);
  });
  await test('lời mời nhận được: nhận lời chưa mở dữ liệu, chủ hồ sơ xác nhận mới có quyền; rời quyền', async () => {
    const a = await api.acceptInvitation('inv_hoa', 'fk-a1'); assert.equal(a.status, 'ACCEPTED');
    assert.equal((await api.listIncomingGrants()).items.length, 0);
    assert.equal((await fail(api.acceptInvitation('inv_hoa', 'fk-a2'))).code, 'RESOURCE_STATE_CONFLICT'); // đã nhận rồi
    simulateOwnerConfirmed('inv_hoa');
    const gs = (await api.listIncomingGrants()).items; assert.equal(gs.length, 1); assert.equal(gs[0].direction, 'INCOMING'); assert.equal(gs[0].scopes.write, true);
    // người nhận không thể rời chiều đi, không thể ngừng chiều đến như chủ
    assert.equal((await fail(api.leaveGrant('gr_minh', { expected_version: 1 }, 'fk-l0'))).code, 'ACCESS_DENIED');
    const left = await api.leaveGrant(gs[0].grant_id, { expected_version: gs[0].version }, 'fk-l1'); assert.equal(left.status, 'REVOKED');
    assert.equal((await api.listIncomingGrants()).items.length, 0);
  });
  await test('từ chối lời mời nhận được', async () => {
    const { familyMock } = await import('../src/features/family/api/mockDb');
    familyMock.invitations.push({ ...familyMock.invitations[0], invitation_id: 'inv_x', status: 'PENDING', version: 1 });
    assert.equal((await api.declineInvitation('inv_x', 'fk-dc')).status, 'DECLINED');
    assert.equal((await api.listIncomingInvitations()).items.some((i) => i.invitation_id === 'inv_x'), false);
  });
  await test('giảm quyền: chỉ bỏ, không thêm; phiên bản; chiều ngược không bị ảnh hưởng', async () => {
    const g0 = (await api.getGrant('gr_minh'));
    const r = await api.reduceGrant('gr_minh', { expected_version: g0.version, scopes: scopes({ health: false }) }, 'fk-rd1');
    assert.equal(r.scopes.health, false); assert.equal(r.scopes.schedule, true); assert.equal(r.version, g0.version + 1);
    assert.equal((await fail(api.reduceGrant('gr_minh', { expected_version: g0.version, scopes: scopes({ health: false }) }, 'fk-rd2'))).code, 'VERSION_CONFLICT');
    assert.equal((await fail(api.reduceGrant('gr_minh', { expected_version: r.version, scopes: scopes() }, 'fk-rd3'))).code, 'ACCESS_DENIED'); // thêm lại health
    assert.equal((await api.listIncomingGrants()).items.length, 0); // chiều đến không đổi
  });
  await test('ngừng toàn bộ chia sẻ: biến khỏi danh sách; ngừng lại → conflict', async () => {
    const g = await api.getGrant('gr_minh'); const rv = await api.revokeGrant('gr_minh', { expected_version: g.version }, 'fk-rv1');
    assert.equal(rv.status, 'REVOKED'); assert.equal((await api.listOutgoingGrants(P)).items.some((x) => x.grant_id === 'gr_minh'), false);
    assert.equal((await fail(api.revokeGrant('gr_minh', { expected_version: rv.version }, 'fk-rv2'))).code, 'RESOURCE_STATE_CONFLICT');
  });
  await test('lỗi mạng khi tạo lời mời', async () => {
    assert.equal((await fail(api.createInvitation(P, { recipient_name: 'network', recipient_email: 'a@b.com', scopes: scopes() }, 'fk-n'))).code, 'NETWORK_ERROR');
  });
  await test('validators và tiện ích', async () => {
    assert.equal(U.validateRecipientName(' '), 'Vui lòng nhập tên người nhận'); assert.equal(U.validateRecipientName('Minh'), null);
    assert.equal(U.validateShareScopes(scopes({ schedule: false, medicine: false, health: false })), 'Hãy chọn ít nhất một dữ liệu để chia sẻ.'); assert.equal(U.validateShareScopes(scopes()), null);
    assert.deepEqual(U.normalizeScopes(scopes({ health: false, medicine: false, write: true, edit: true })), scopes({ health: false, medicine: false }));
    assert.equal(U.normalizeScopes(scopes({ write: true })).write, true);
    const cur = scopes({ write: true });
    assert.equal(U.validateReduce(cur, cur), 'Bạn chưa bỏ quyền nào.'); assert.equal(U.validateReduce(cur, scopes({ schedule: false, medicine: false, health: false })), 'Để dừng hoàn toàn, hãy chọn "Ngừng toàn bộ chia sẻ".');
    assert.equal(U.validateReduce(scopes(), scopes({ write: true })), 'Tăng quyền cần một lần đồng ý mới.'); assert.equal(U.validateReduce(cur, scopes({ write: false })), null);
    assert.equal(U.dataScopeText(scopes({ health: false })), 'Lịch thuốc, Ghi nhận thuốc'); assert.equal(U.scopeRows(scopes())[3][1], 'Không được phép');
    assert.equal(U.invitationStatus({ status: 'ACCEPTED', direction: 'OUTGOING', counterpart_name: 'Minh' }).label, 'Chờ bạn xác nhận');
    assert.equal(U.invitationStatus({ status: 'PENDING', direction: 'OUTGOING', counterpart_name: 'Minh' }).label, 'Chờ Minh phản hồi');
  });
  await test('API thật (fetch giả): đường dẫn giả định, Idempotency-Key, Authorization', async () => {
    const calls: any[] = []; (globalThis as any).fetch = async (url: string, init: any) => { calls.push({ url, ...init }); return { status: 200, ok: true, headers: { get: () => null }, text: async () => '{}' }; };
    await t.saveAccessToken('TKN');
    await familyApi.listOutgoingGrants('pr_1'); await familyApi.listIncomingGrants(); await familyApi.listOutgoingInvitations('pr_1'); await familyApi.listIncomingInvitations();
    await familyApi.createInvitation('pr_1', { recipient_name: 'A', recipient_email: 'a@b.com', scopes: scopes() }, 'K1');
    await familyApi.cancelInvitation('inv_1', 'K2'); await familyApi.acceptInvitation('inv_1', 'K3'); await familyApi.confirmInvitation('inv_1', 'K4');
    await familyApi.reduceGrant('gr_1', { expected_version: 1, scopes: scopes() }, 'K5'); await familyApi.revokeGrant('gr_1', { expected_version: 2 }, 'K6');
    const B = 'https://healthmata-api.onrender.com/api/v1';
    const exp: [string, string, string | undefined][] = [
      ['GET', '/profiles/pr_1/access-grants', undefined], ['GET', '/access-grants/received', undefined], ['GET', '/profiles/pr_1/invitations', undefined], ['GET', '/invitations/received', undefined],
      ['POST', '/profiles/pr_1/invitations', 'K1'], ['DELETE', '/invitations/inv_1', 'K2'], ['POST', '/invitations/inv_1/accept', 'K3'], ['POST', '/invitations/inv_1/confirm', 'K4'],
      ['PATCH', '/access-grants/gr_1', 'K5'], ['POST', '/access-grants/gr_1/revoke', 'K6'],
    ];
    exp.forEach(([m, p, k], i) => { assert.equal(calls[i].method, m, p); assert.equal(calls[i].url, B + p); assert.equal(calls[i].headers.Authorization, 'Bearer TKN'); assert.equal(calls[i].headers['Idempotency-Key'], k, p); });
    assert.deepEqual(JSON.parse(calls[8].body), { expected_version: 1, scopes: scopes() });
  });
  console.log(out.join('\n')); process.exit(out.some((x) => x.startsWith('FAIL')) ? 1 : 0);
})();
