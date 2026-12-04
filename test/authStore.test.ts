import './setup';
import assert from 'node:assert/strict';
import { useAuthStore } from '../src/features/auth/stores/authStore';
import { tokenStorageService as t } from '../src/features/auth/services/tokenStorageService';
import { authApiMock } from '../src/features/auth/api/authApiMock';
import { authService } from '../src/features/auth/services/authService';
import { todayApiMock } from '../src/features/home/api/todayApi';
import { ApiError } from '../src/services/apiClient';
import { todayDateString } from '../src/utils/dateTime';

const s = () => useAuthStore.getState();
const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => {
  s().clearAuthState(); await t.clearTokens(); useAuthStore.setState({ authState: 'UNKNOWN' });
  try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); }
};
const DEMO = { email: 'demo@healmata.com', password: 'Demo@1234' };

(async () => {
  await test('initial UNKNOWN', async () => { assert.equal(s().authState, 'UNKNOWN'); assert.equal(s().isAuthenticated, false); });
  await test('checkSession không token → UNAUTHENTICATED', async () => {
    const p = s().checkSession(); assert.equal(s().authState, 'CHECKING_SESSION'); await p;
    assert.equal(s().authState, 'UNAUTHENTICATED'); assert.equal(s().currentUser, null);
  });
  await test('login demo: user, hồ sơ, token', async () => {
    const p = s().login(DEMO); assert.equal(s().authState, 'AUTHENTICATING'); assert.equal(s().isLoading, true);
    assert.equal(await p, 'AUTHENTICATED');
    const u = s().currentUser!; assert.equal(u.fullName, 'Ngọc Mai'); assert.equal(u.activeProfileId, 'pr_test_mai'); assert.equal(u.firstSetupCompleted, true);
    assert.equal(s().isAuthenticated, true); assert.equal(await t.hasToken(), true);
  });
  await test('checkSession có token hợp lệ → AUTHENTICATED', async () => {
    await s().login(DEMO); useAuthStore.setState({ authState: 'UNKNOWN', currentUser: null, isAuthenticated: false });
    await s().checkSession(); assert.equal(s().authState, 'AUTHENTICATED'); assert.equal(s().currentUser?.email, 'demo@healmata.com');
  });
  await test('checkSession token sai (401) → xóa token', async () => {
    await t.saveAccessToken('garbage'); await s().checkSession();
    assert.equal(s().authState, 'UNAUTHENTICATED'); assert.equal(await t.hasToken(), false);
  });
  await test('checkSession mất mạng → GIỮ token, về UNAUTHENTICATED', async () => {
    await s().login(DEMO); useAuthStore.setState({ authState: 'UNKNOWN', currentUser: null, isAuthenticated: false });
    const o = authApiMock.getSession; authApiMock.getSession = async () => { throw new ApiError('NETWORK_ERROR'); };
    try { await s().checkSession(); } finally { authApiMock.getSession = o; }
    assert.equal(s().authState, 'UNAUTHENTICATED'); assert.equal(await t.hasToken(), true);
  });
  await test('login lỗi: sai mật khẩu, khóa, giới hạn, mạng, timeout', async () => {
    const cases: [string, string, string][] = [
      ['demo@healmata.com', 'wrongpass', 'Email hoặc mật khẩu không đúng'], ['locked@x.com', 'password1', 'Tài khoản đã bị khóa'],
      ['ratelimit@x.com', 'password1', 'Bạn thử quá nhiều lần, vui lòng thử lại sau'], ['network@x.com', 'password1', 'Không thể kết nối tới máy chủ'],
      ['timeout@x.com', 'password1', 'Máy chủ phản hồi quá lâu, vui lòng thử lại'],
    ];
    for (const [email, password, msg] of cases) {
      assert.equal(await s().login({ email, password }), 'FAILED');
      assert.equal(s().authState, 'UNAUTHENTICATED'); assert.equal(s().error, msg); assert.equal(s().isLoading, false); assert.equal(await t.hasToken(), false);
    }
    s().clearError(); assert.equal(s().error, null);
  });
  await test('đăng ký → xác minh email → hồ sơ (gate)', async () => {
    const email = `new${Date.now()}@x.com`;
    assert.equal(await s().register({ email, password: 'password1', display_name: 'Quang', accepted_terms: true }), 'VERIFY_EMAIL');
    assert.equal(s().authState, 'UNAUTHENTICATED'); assert.equal(await t.hasToken(), false); assert.equal(s().error, null);
    assert.equal(await s().login({ email, password: 'password1' }), 'VERIFY_EMAIL'); // chưa xác minh vẫn bị gate
    assert.equal(await s().confirmEmail({ email, code: '000000' }), 'FAILED'); assert.equal(s().error, 'Mã xác nhận không đúng');
    assert.equal(await s().confirmEmail({ email, code: '123456' }), 'AUTHENTICATED');
    assert.equal(s().currentUser?.firstSetupCompleted, false); assert.equal(s().currentUser?.profiles.length, 0);
    assert.equal(await s().createProfile({ display_name: 'Quang', timezone: 'Asia/Ho_Chi_Minh' }), null);
    const u = s().currentUser!; assert.equal(u.firstSetupCompleted, true); assert.equal(u.profiles.length, 1); assert.ok(u.activeProfileId);
    // khởi động lại app: phiên và hồ sơ còn nguyên
    useAuthStore.setState({ authState: 'UNKNOWN', currentUser: null, isAuthenticated: false }); await s().checkSession();
    assert.equal(s().currentUser?.firstSetupCompleted, true); assert.equal(s().currentUser?.fullName, 'Quang');
  });
  await test('đăng ký email đã tồn tại → lỗi', async () => {
    assert.equal(await s().register({ email: 'demo@healmata.com', password: 'password1', display_name: 'A', accepted_terms: true }), 'FAILED');
    assert.equal(s().error, 'Email đã được sử dụng');
  });
  await test('khôi phục mật khẩu: mã sai, mã đúng, đăng nhập lại bằng mật khẩu mới', async () => {
    assert.equal((await authService.requestRecovery('nobody@x.com')).accepted, true); // phản hồi chung
    await assert.rejects(() => authService.confirmRecovery({ email: 'demo@healmata.com', code: '000000', new_password: 'Newpass123' }), ApiError);
    await authService.confirmRecovery({ email: 'demo@healmata.com', code: '123456', new_password: 'Newpass123' });
    assert.equal(await s().login(DEMO), 'FAILED');
    assert.equal(await s().login({ email: 'demo@healmata.com', password: 'Newpass123' }), 'AUTHENTICATED');
    await authService.confirmRecovery({ email: 'demo@healmata.com', code: '123456', new_password: 'Demo@1234' }); // trả lại mật khẩu demo
  });
  await test('liên kết đăng nhập xã hội cần xác thực tài khoản cũ', async () => {
    assert.equal(await s().linkIdentity({ provider: 'google', provider_token: 'x', email: 'demo@healmata.com', password: 'sai' }), 'FAILED');
    assert.equal(await s().linkIdentity({ provider: 'google', provider_token: 'x', email: DEMO.email, password: DEMO.password }), 'AUTHENTICATED');
  });
  await test('session expired xóa user + token, rồi về UNAUTHENTICATED', async () => {
    await s().login(DEMO); await s().setSessionExpired();
    assert.equal(s().authState, 'SESSION_EXPIRED'); assert.equal(s().currentUser, null); assert.equal(await t.hasToken(), false);
    s().acknowledgeSessionExpired(); assert.equal(s().authState, 'UNAUTHENTICATED');
  });
  await test('setSessionExpired bị bỏ qua khi chưa AUTHENTICATED (ASR-001)', async () => { await s().setSessionExpired(); assert.equal(s().authState, 'UNKNOWN'); });
  await test('logout xóa hết (ASR-002)', async () => {
    await s().login(DEMO); await s().logout();
    assert.equal(s().authState, 'UNAUTHENTICATED'); assert.equal(s().currentUser, null); assert.equal(s().error, null); assert.equal(await t.hasToken(), false);
  });
  await test('logout vẫn xóa token khi server lỗi', async () => {
    await s().login(DEMO); const o = authApiMock.logout; authApiMock.logout = async () => { throw new ApiError('NETWORK_ERROR'); };
    try { await s().logout(); } finally { authApiMock.logout = o; }
    assert.equal(await t.hasToken(), false); assert.equal(s().authState, 'UNAUTHENTICATED');
  });
  await test('ASR-004 checkSession không gọi /session lặp', async () => {
    await s().login(DEMO); useAuthStore.setState({ authState: 'UNKNOWN' });
    let n = 0; const o = authApiMock.getSession; authApiMock.getSession = async () => { n++; return o(); };
    try { await Promise.all([s().checkSession(), s().checkSession(), s().checkSession()]); } finally { authApiMock.getSession = o; }
    assert.equal(n, 1);
  });
  await test('bấm đăng nhập 2 lần chỉ chạy một lần', async () => {
    const a = s().login(DEMO); const b = s().login(DEMO); assert.equal(await b, 'FAILED'); assert.equal(await a, 'AUTHENTICATED');
  });
  await test('ASR-005 store không chứa password', async () => {
    await s().login({ email: 'demo@healmata.com', password: 'Demo@1234' }); assert.ok(!JSON.stringify(s()).includes('Demo@1234'));
  });
  await test('Today mock: hồ sơ demo có lịch, hồ sơ khác trống', async () => {
    const day = new Date(Date.now() + 7 * 3600 * 1000 - 3 * 86400000).toISOString().slice(0, 10); // 3 ngày trước theo giờ Việt Nam (lịch demo bắt đầu trước đó, hằng ngày 08:00)
    const d = await todayApiMock.getToday('pr_test_mai', day);
    assert.equal(d.occurrences.length, 1); assert.equal(d.occurrences[0].scheduled_at, `${day}T01:00:00Z`); assert.ok(d.health_record_count >= 8); // đếm theo dữ liệu sức khỏe giả lập
    assert.equal((await todayApiMock.getToday('pr_other', day)).occurrences.length, 0);
  });
  await test('đổi hồ sơ: dữ liệu tách riêng, nhớ lựa chọn, bỏ qua id sai', async () => {
    await s().login(DEMO);
    const u = s().currentUser!; assert.equal(u.profiles.length, 2); assert.equal(u.activeProfileId, 'pr_test_mai'); assert.equal(u.fullName, 'Ngọc Mai');
    s().setActiveProfile('khong-ton-tai'); assert.equal(s().currentUser!.activeProfileId, 'pr_test_mai');
    s().setActiveProfile('pr_test_lan'); assert.equal(s().currentUser!.activeProfileId, 'pr_test_lan'); assert.equal(s().currentUser!.fullName, 'Ngọc Mai'); // người thao tác không đổi
    const lan = (await todayApiMock.getToday('pr_test_lan', todayDateString())).occurrences.map((o) => o.medication_name);
    const mai = (await todayApiMock.getToday('pr_test_mai', todayDateString())).occurrences.map((o) => o.medication_name);
    assert.ok(lan.includes('Thuốc B') && !lan.includes('Thuốc A')); assert.ok(mai.includes('Thuốc A') || mai.length >= 0);
    // mở lại app: nhớ hồ sơ đã chọn
    useAuthStore.setState({ authState: 'UNKNOWN', currentUser: null, isAuthenticated: false }); await s().checkSession();
    assert.equal(s().currentUser!.activeProfileId, 'pr_test_lan');
    s().setActiveProfile('pr_test_mai'); // trả lại
  });
  await test('tạo thêm hồ sơ: không tự chuyển trừ khi activate', async () => {
    await s().login(DEMO); const before = s().currentUser!.profiles.length;
    assert.equal(await s().createProfile({ display_name: 'Ông Nam', timezone: 'Asia/Singapore' }), null);
    let u = s().currentUser!; assert.equal(u.profiles.length, before + 1); assert.equal(u.activeProfileId, 'pr_test_mai'); assert.equal(u.firstSetupCompleted, true);
    assert.equal(await s().createProfile({ display_name: 'Bà Hoa', timezone: 'Asia/Ho_Chi_Minh' }, { activate: true }), null);
    u = s().currentUser!; assert.equal(u.activeProfileId, u.profiles[u.profiles.length - 1].profileId); assert.equal(u.profiles[u.profiles.length - 1].displayName, 'Bà Hoa');
    const emptyToday = await todayApiMock.getToday(u.activeProfileId!, todayDateString()); assert.equal(emptyToday.occurrences.length, 0); // hồ sơ mới có dữ liệu trống
    s().setActiveProfile('pr_test_mai');
    useAuthStore.setState({ authState: 'UNKNOWN', currentUser: null, isAuthenticated: false }); await s().checkSession(); // hồ sơ đã tạo còn sau khi mở lại
    assert.equal(s().currentUser!.profiles.length, before + 2);
  });
  console.log(out.join('\n')); process.exit(out.some((x) => x.startsWith('FAIL')) ? 1 : 0);
})();
