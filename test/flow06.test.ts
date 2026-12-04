import './setup';
import assert from 'node:assert/strict';
import { useAuthStore } from '../src/features/auth/stores/authStore';
import { tokenStorageService as t } from '../src/features/auth/services/tokenStorageService';
import { accessFor } from '../src/features/auth/utils/subjectAccess';
import type { AuthProfile } from '../src/features/auth/types';
import { simulateOwnerConfirmed, simulateRecipientAccepted } from '../src/features/family/api/devTools';
import { familyApiMock } from '../src/features/family/api/familyApiMock';
import { familyMock } from '../src/features/family/api/mockDb';
import { scopeRows } from '../src/features/family/utils';
import { grantToSharedProfile, syncSharedProfiles } from '../src/features/family/services/sharedProfileSync';
import { medicationApiMock } from '../src/features/medication/api/medicationApiMock';
import { healthApiMock } from '../src/features/health/api/healthApiMock';
import { todayApiMock } from '../src/features/home/api/todayApi';
import { todayDateString } from '../src/utils/dateTime';

const s = () => useAuthStore.getState();
const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => {
  try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); }
};
const scopes = (o: Partial<Record<'schedule' | 'medicine' | 'health' | 'write' | 'edit', boolean>> = {}) => ({ schedule: false, medicine: false, health: false, write: false, edit: false, ...o });
const shared = (o: Parameters<typeof scopes>[0], active = true): AuthProfile => ({ profileId: 'pr_x', displayName: 'X', timezone: 'Asia/Ho_Chi_Minh', access: { grantId: 'gr_x', ownerName: 'X', scopes: scopes(o), active } });

(async () => {
  await test('quyền theo hồ sơ: hồ sơ của mình toàn quyền, hồ sơ được chia sẻ theo phạm vi, xem và ghi tách riêng', async () => {
    const own = accessFor({ profileId: 'p', displayName: 'P', timezone: 'x' });
    assert.ok(own.active && !own.isShared && own.canManageSchedule && own.canConfirmDose && own.canAmendDose && own.canWriteHealth && own.canAmendHealth);
    const none = accessFor(null); assert.ok(!none.active && !none.canViewSchedule && !none.canWriteHealth);
    // chỉ xem: không ghi được gì
    const view = accessFor(shared({ schedule: true, medicine: true, health: true }));
    assert.ok(view.isShared && view.active && view.canViewSchedule && view.canViewMedicine && view.canViewHealth);
    assert.ok(!view.canManageSchedule && !view.canConfirmDose && !view.canWriteHealth && !view.canAmendDose && !view.canAmendHealth && !view.canWrite);
    // nhập hộ nhưng chỉ ở nhóm được cấp
    const w = accessFor(shared({ medicine: true, health: true, write: true }));
    assert.ok(w.canConfirmDose && w.canWriteHealth && !w.canManageSchedule); // không có quyền lịch thuốc nên không quản lý được lịch
    assert.ok(!w.canAmendDose && !w.canAmendHealth); // hiệu chỉnh cần thêm quyền edit
    const e = accessFor(shared({ schedule: true, medicine: true, health: true, write: true, edit: true }));
    assert.ok(e.canManageSchedule && e.canConfirmDose && e.canAmendDose && e.canWriteHealth && e.canAmendHealth);
    // có write nhưng không có nhóm dữ liệu: không ghi được
    const bare = accessFor(shared({ write: true })); assert.ok(!bare.canConfirmDose && !bare.canWriteHealth && !bare.canManageSchedule);
    // grant đã mất
    const lost = accessFor(shared({ schedule: true, medicine: true, health: true, write: true, edit: true }, false));
    assert.ok(lost.isShared && !lost.active && !lost.canViewSchedule && !lost.canViewMedicine && !lost.canWriteHealth && lost.grantId === 'gr_x');
  });

  await test('hồ sơ chia sẻ trong store: đồng bộ từ grant chiều đến, chọn xem, giảm quyền, thu hồi', async () => {
    s().clearAuthState(); await t.clearTokens();
    await s().login({ email: 'demo@healmata.com', password: 'Demo@1234' }); assert.equal(s().authState, 'AUTHENTICATED');
    const ownId = s().currentUser!.activeProfileId!;
    assert.deepEqual(await syncSharedProfiles(), []); // chưa có grant chiều đến
    // nhận lời mời, chủ hồ sơ xác nhận → có grant chiều đến
    await familyApiMock.acceptInvitation('inv_hoa', 'f06-a1'); simulateOwnerConfirmed('inv_hoa');
    const list = await syncSharedProfiles();
    assert.equal(list.length, 1); assert.equal(list[0].profileId, 'pr_hoa'); assert.equal(list[0].displayName, 'Dì Hoa');
    assert.deepEqual(list[0].access?.scopes, scopes({ schedule: true, medicine: true, health: true, write: true })); assert.equal(list[0].access?.active, true);
    assert.equal(s().currentUser!.sharedProfiles?.length, 1);
    // chọn xem hồ sơ được chia sẻ
    s().setActiveProfile('pr_hoa'); assert.equal(s().currentUser!.activeProfileId, 'pr_hoa');
    s().setActiveProfile('pr_khong_co'); assert.equal(s().currentUser!.activeProfileId, 'pr_hoa'); // hồ sơ lạ bị bỏ qua
    const a = accessFor(s().currentUser!.sharedProfiles![0]);
    assert.ok(a.canConfirmDose && a.canWriteHealth && a.canManageSchedule && !a.canAmendDose && !a.canAmendHealth);
    // người chủ giảm quyền (tắt sức khỏe, tắt nhập hộ): lần đồng bộ sau phản ánh ngay
    const g = familyMock.grants.find((x) => x.grant_id === 'gr_in_inv_hoa')!; g.scopes = scopes({ schedule: true, medicine: true }); g.version += 1;
    await syncSharedProfiles();
    const reduced = accessFor(s().currentUser!.sharedProfiles![0]);
    assert.ok(reduced.canViewMedicine && !reduced.canViewHealth && !reduced.canConfirmDose && !reduced.canManageSchedule && !reduced.canWriteHealth);
    // thu hồi: hồ sơ đang xem vẫn còn trong danh sách nhưng mất hết quyền (hiện "Quyền truy cập đã thay đổi")
    g.status = 'REVOKED'; await syncSharedProfiles();
    const lost = s().currentUser!.sharedProfiles!; assert.equal(lost.length, 1); assert.equal(s().currentUser!.activeProfileId, 'pr_hoa');
    const la = accessFor(lost[0]); assert.ok(la.isShared && !la.active && !la.canViewMedicine && la.grantId === 'gr_in_inv_hoa');
    // đang không xem hồ sơ đó thì bị bỏ khỏi danh sách
    s().setActiveProfile(ownId); await syncSharedProfiles(); assert.equal(s().currentUser!.sharedProfiles!.length, 0);
    assert.equal(grantToSharedProfile({ ...g, status: 'ACTIVE' }).access?.grantId, 'gr_in_inv_hoa');
    g.status = 'ACTIVE'; g.scopes = scopes({ schedule: true, medicine: true, health: true, write: true }); // trả lại cho các bước sau
  });

  await test('dữ liệu hồ sơ người thân: Hôm nay, ghi nhận thuốc hộ có người thao tác, số đo hộ', async () => {
    const today = todayDateString();
    const res = await todayApiMock.getToday('pr_hoa', today);
    assert.equal(res.occurrences.length, 1); assert.equal(res.occurrences[0].medication_name, 'Thuốc huyết áp'); assert.equal(res.health_record_count, 3);
    // hồ sơ của mình không lẫn dữ liệu người thân
    assert.ok(!(await todayApiMock.getToday('pr_test_mai', today)).occurrences.some((o) => o.medication_name === 'Thuốc huyết áp'));
    const occ = res.occurrences[0];
    const d = await medicationApiMock.getDoseOccurrence('pr_hoa', occ.occurrence_id);
    assert.deepEqual(d.allowed_actions, ['CONFIRM_TAKEN']);
    // người thao tác là tài khoản đang đăng nhập (không phải chủ hồ sơ)
    const actor = s().currentUser!.fullName;
    await medicationApiMock.reportDoseEvent('pr_hoa', occ.occurrence_id, { type: 'CONFIRM_TAKEN', expected_version: d.version, reported_taken_at: `${today}T07:35:00+07:00` }, 'f06-c1');
    const after = await medicationApiMock.getDoseOccurrence('pr_hoa', occ.occurrence_id);
    assert.equal(after.status, 'CONFIRMED'); assert.equal(after.current_event?.actor_name, actor); assert.notEqual(actor, 'Dì Hoa');
    // số đo hộ
    const before = (await healthApiMock.listRecords('pr_hoa', today, today)).items.length;
    const rec = await healthApiMock.createRecord('pr_hoa', { kind: 'MEASUREMENT', metric: 'BLOOD_PRESSURE', value: '125 / 80', unit: 'mmHg', measured_at: `${today}T08:30:00+07:00`, source: 'SELF_ENTRY' }, 'f06-h1');
    assert.equal(rec.actor_name, actor); assert.equal(rec.profile_id, 'pr_hoa');
    assert.equal((await healthApiMock.listRecords('pr_hoa', today, today)).items.length, before + 1);
  });
  await test('Flow 07: giảm quyền (tự gỡ nhập hộ khi hết xem), ngừng chia sẻ, rời quyền, thu hồi có hiệu lực ngay', async () => {
    // lời mời → người nhận đồng ý → chủ xác nhận → grant chiều đi
    const inv = await familyApiMock.createInvitation('pr_test_mai', { recipient_name: 'Chú Bảy', recipient_email: 'bay@example.com', scopes: scopes({ schedule: true, medicine: true, health: true, write: true, edit: true }) }, 'f07-i1');
    simulateRecipientAccepted(inv.invitation_id);
    const g0 = await familyApiMock.confirmInvitation(inv.invitation_id, 'f07-i2'); assert.equal(g0.status, 'ACTIVE');
    // giảm quyền: bỏ hết xem thuốc và sức khỏe → server gỡ luôn nhập hộ và hiệu chỉnh (prototype)
    const g1 = await familyApiMock.reduceGrant(g0.grant_id, { expected_version: g0.version, scopes: scopes({ schedule: true, write: true, edit: true }) }, 'f07-r1');
    assert.deepEqual(g1.scopes, scopes({ schedule: true })); assert.equal(g1.version, g0.version + 1);
    assert.deepEqual(scopeRows(g1.scopes), [['Lịch thuốc', 'Được xem'], ['Ghi nhận thuốc', 'Không được chia sẻ'], ['Sức khỏe', 'Không được chia sẻ'], ['Nhập hộ', 'Không được phép'], ['Hiệu chỉnh', 'Không được phép']]);
    // ngừng chia sẻ: đúng phiên bản, một lần; gọi lại cùng khóa trả kết quả cũ; sau đó mọi thao tác đều báo trạng thái không phù hợp
    await assert.rejects(familyApiMock.revokeGrant(g0.grant_id, { expected_version: g0.version }, 'f07-v0'), (e: any) => e.code === 'VERSION_CONFLICT');
    const r1 = await familyApiMock.revokeGrant(g0.grant_id, { expected_version: g1.version }, 'f07-v1'); const r2 = await familyApiMock.revokeGrant(g0.grant_id, { expected_version: g1.version }, 'f07-v1');
    assert.equal(r1.status, 'REVOKED'); assert.deepEqual(r1, r2);
    await assert.rejects(familyApiMock.revokeGrant(g0.grant_id, { expected_version: r1.version }, 'f07-v2'), (e: any) => e.code === 'RESOURCE_STATE_CONFLICT');
    await assert.rejects(familyApiMock.reduceGrant(g0.grant_id, { expected_version: r1.version, scopes: scopes({ schedule: true }) }, 'f07-r2'), (e: any) => e.code === 'RESOURCE_STATE_CONFLICT');
    assert.ok(!(await familyApiMock.listOutgoingGrants('pr_test_mai')).items.some((x) => x.grant_id === g0.grant_id && x.status === 'ACTIVE')); // không còn trong "Đang chia sẻ"

    // người nhận rời quyền: hồ sơ đang xem mất quyền ngay ở lần đồng bộ sau; dữ liệu gốc không bị xóa
    const inc = (await familyApiMock.listIncomingGrants()).items.find((x) => x.grant_id === 'gr_in_inv_hoa')!; assert.equal(inc.status, 'ACTIVE');
    await syncSharedProfiles(); s().setActiveProfile('pr_hoa');
    assert.ok(accessFor(s().currentUser!.sharedProfiles!.find((p) => p.profileId === 'pr_hoa')).canViewMedicine);
    const left = await familyApiMock.leaveGrant(inc.grant_id, { expected_version: inc.version }, 'f07-l1'); assert.equal(left.status, 'REVOKED');
    await syncSharedProfiles();
    const lost = accessFor(s().currentUser!.sharedProfiles!.find((p) => p.profileId === 'pr_hoa'));
    assert.ok(lost.isShared && !lost.active && !lost.canViewMedicine && !lost.canViewHealth && !lost.canConfirmDose && lost.grantId === inc.grant_id); // góc nhìn sau mất quyền
    assert.ok((await healthApiMock.listRecords('pr_hoa', todayDateString(), todayDateString())).items.length > 0); // dữ liệu gốc của chủ hồ sơ vẫn còn
    await assert.rejects(familyApiMock.leaveGrant(inc.grant_id, { expected_version: left.version }, 'f07-l2'), (e: any) => e.code === 'RESOURCE_STATE_CONFLICT');
  });
  console.log(out.join('\n'));
})();
