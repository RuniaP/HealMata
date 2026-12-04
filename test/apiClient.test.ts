import './setup';
import assert from 'node:assert/strict';
import { deviceIdService } from '../src/features/auth/services/deviceIdService';
import { authApi, AUTH_ENDPOINTS, SEED_ACCOUNT_ID, refreshAccessToken, clearLiveSessionCache } from '../src/features/auth/api/authApi';
import { apiClient, ApiError, CLIENT_ERROR, createIdempotencyKey } from '../src/services/apiClient';
import { tokenStorageService as t } from '../src/features/auth/services/tokenStorageService';
import { toAuthErrorMessage } from '../src/features/auth/utils/authErrorMapper';

type Call = { url: string; method?: string; headers: Record<string, string>; body?: string };
let calls: Call[] = [];
const reply = (status: number, body: unknown, headers: Record<string, string> = {}) => async (url: string, init: any) => {
  calls.push({ url, method: init.method, headers: init.headers, body: init.body });
  return { status, ok: status >= 200 && status < 300, headers: { get: (k: string) => headers[k] ?? null }, text: async () => (body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body)) };
};
const setFetch = (f: any) => ((globalThis as any).fetch = f);
const BASE = 'https://healthmata-api.onrender.com/api/v1';
const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => {
  calls = []; apiClient.setUnauthorizedHandler(null); apiClient.setTokenRefresher(null); clearLiveSessionCache(); await t.clearTokens();
  try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); }
};
const fail = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e as ApiError; } throw new Error('không ném lỗi'); };
const bsession = (over: any = {}) => ({ success: true, data: { session: { access_token: 'ACC1', refresh_token: 'REF1', token_type: 'Bearer', expires_in: 900 }, user: { id: 'u_1', email: 'test@example.com', account_status: 'active', first_setup_completed: false, ...over } }, message: 'SIGN_IN_SUCCESS' });
const ok = (data: unknown) => ({ success: true, data, message: 'OK' });
const errBody = (code: string, message = 'msg') => ({ success: false, error: { code, message } });

(async () => {
  await test('login: URL, headers, body; bóc envelope và dịch sang SessionResponse', async () => {
    setFetch(reply(200, bsession()));
    const r = await authApi.login({ email: 'test@example.com', password: 'CorrectPassword123!' });
    const c = calls[0];
    assert.equal(c.url, BASE + '/auth/sign-in/email'); assert.equal(c.method, 'POST'); assert.equal(c.headers.Accept, 'application/json');
    assert.equal(c.headers['Content-Type'], 'application/json'); assert.equal(c.headers.Authorization, undefined); assert.ok(c.headers['X-Correlation-ID']);
    const sent = JSON.parse(c.body!); const did = await deviceIdService.get(); assert.ok(did.length >= 8); assert.deepEqual(sent, { email: 'test@example.com', password: 'CorrectPassword123!', device_id: did, platform: 'android' }); // device_id ổn định giữa các lần gọi
    assert.equal(r.session?.token, 'ACC1'); assert.equal(r.session?.refresh_token, 'REF1'); assert.equal(r.session?.expires_in, 900);
    assert.equal(r.account.account_id, 'u_1'); assert.equal(r.account.status, 'ACTIVE'); assert.equal(r.next_step, null); // chưa bật HONOR_FIRST_SETUP_FLAG
    assert.equal((await authApi.getSession()).account.email, 'test@example.com'); assert.equal(calls.length, 1); // getSession dùng cache, không gọi mạng
  });
  await test('JSON thuần (không envelope) vẫn dùng được', async () => {
    setFetch(reply(200, { a: 1 })); assert.deepEqual(await apiClient.get('/x'), { a: 1 });
    setFetch(reply(200, ok({ a: 2 }))); assert.deepEqual(await apiClient.get('/x'), { a: 2 });
  });
  await test('endpoint Flow 01 thật: method, đường dẫn, body, Authorization', async () => {
    setFetch(reply(200, bsession({ first_setup_completed: true })));
    await authApi.exchangeProvider({ provider: 'google', provider_token: 'IDTOK' });
    setFetch(reply(200, ok({ delivery_channel: 'email', resend_available_in_seconds: 60 })));
    const rec = await authApi.requestRecovery({ email: 'a@b.com' });
    assert.deepEqual(rec, { accepted: true, resend_after: 60 });
    setFetch(reply(200, ok({ status: 'ok' }))); await authApi.health();
    assert.equal(calls[0].url, BASE + AUTH_ENDPOINTS.signInSocial); assert.deepEqual(JSON.parse(calls[0].body!), { provider: 'google', identity_token: 'IDTOK', platform: 'android' });
    assert.equal(calls[1].url, BASE + '/auth/recovery'); assert.deepEqual(JSON.parse(calls[1].body!), { email: 'a@b.com' });
    assert.equal(calls[2].url, BASE + '/auth/health'); assert.equal(calls[2].method, 'GET');
  });
  await test('liên kết: đăng nhập tài khoản cũ rồi POST /auth/providers/link bằng access token vừa nhận', async () => {
    let n = 0; setFetch(async (url: string, init: any) => { n++; return reply(200, url.endsWith('/sign-in/email') ? bsession() : ok({ provider: 'google', linked_at: 'x' }))(url, init); });
    const r = await authApi.linkIdentity({ provider: 'google', provider_token: 'IDTOK', email: 'a@b.com', password: 'pw' });
    assert.equal(n, 2); assert.equal(r.session?.token, 'ACC1');
    assert.equal(calls[1].url, BASE + '/auth/providers/link'); assert.equal(calls[1].headers.Authorization, 'Bearer ACC1');
    assert.deepEqual(JSON.parse(calls[1].body!), { provider: 'google', identity_token: 'IDTOK' });
    assert.equal(await t.getAccessToken(), null); // chưa lưu phiên (authService lưu sau khi thành công)
    // 409 PROVIDER_ALREADY_LINKED: không để lại phiên, báo đúng lỗi
    calls = []; setFetch(async (url: string, init: any) => url.endsWith('/sign-in/email') ? reply(200, bsession())(url, init) : reply(409, errBody('PROVIDER_ALREADY_LINKED'))(url, init));
    const e = await fail(authApi.linkIdentity({ provider: 'google', provider_token: 'T', email: 'a@b.com', password: 'pw' }));
    assert.equal(e.code, 'PROVIDER_ALREADY_LINKED'); assert.equal(toAuthErrorMessage(e, 'link'), 'Tài khoản mạng xã hội này đã được liên kết với người dùng khác');
    assert.equal(toAuthErrorMessage(new ApiError('ACCOUNT_LINK_REQUIRED', 409), 'login'), 'Email này đã có tài khoản HealMata. Hãy đăng nhập tài khoản đó để liên kết');
  });
  await test('phần backend chưa có: báo FEATURE_NOT_AVAILABLE, không gọi mạng', async () => {
    setFetch(reply(200, {}));
    for (const run of [() => authApi.register({ email: 'a', password: 'b', display_name: 'c', accepted_terms: true }), () => authApi.sendEmailVerification({ email: 'a' }),
      () => authApi.confirmEmailVerification({ email: 'a', code: '1' }), () => authApi.confirmRecovery({ email: 'a', code: '1', new_password: 'x' })]) {
      const e = await fail(run()); assert.equal(e.code, 'FEATURE_NOT_AVAILABLE'); assert.equal(toAuthErrorMessage(e), 'Tính năng này chưa được máy chủ hỗ trợ');
    }
    assert.equal(calls.length, 0);
  });
  await test('/profiles: có endpoint thì dùng; 404 thì chỉ dùng hồ sơ seed của tài khoản mẫu, tài khoản khác không có hồ sơ (không suy ra từ mã tài khoản)', async () => {
    setFetch(reply(200, bsession({ id: SEED_ACCOUNT_ID, first_setup_completed: true }))); await authApi.login({ email: 'test@example.com', password: 'x' }); await t.saveAccessToken('ACC1');
    setFetch(reply(200, ok({ items: [{ profile_id: 'p1', display_name: 'Mai', timezone: 'Asia/Ho_Chi_Minh' }] })));
    assert.equal((await authApi.listProfiles()).items[0].profile_id, 'p1'); assert.equal(calls.at(-1)!.url, BASE + '/profiles'); assert.equal(calls.at(-1)!.headers.Authorization, 'Bearer ACC1');
    setFetch(reply(404, errBody('RESOURCE_NOT_FOUND')));
    assert.deepEqual((await authApi.listProfiles()).items.map((p) => [p.profile_id, p.display_name]), [['a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Test Patient Mai'], ['a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a99', 'Profile B']]);
    // tài khoản khác: mã hồ sơ khác mã tài khoản trong CSDL nên không có hồ sơ nào để dùng
    setFetch(reply(200, bsession({ id: 'c1aebc99-9c0b-4ef8-bb6d-6bb9bd380b22' }))); await authApi.login({ email: 'new@example.com', password: 'x' });
    setFetch(reply(404, errBody('RESOURCE_NOT_FOUND'))); assert.deepEqual((await authApi.listProfiles()).items, []);
    assert.equal((await fail(authApi.createProfile({ display_name: 'B', timezone: 'Asia/Ho_Chi_Minh' }))).code, 'FEATURE_NOT_AVAILABLE');
  });
  await test('email gửi lên đã cắt khoảng trắng và viết thường (cột email của Postgres phân biệt hoa thường); đăng nhập mạng xã hội không gửi device_id', async () => {
    setFetch(reply(200, bsession())); await authApi.login({ email: '  Test@Example.COM ', password: 'x' }); assert.equal(JSON.parse(calls[0].body!).email, 'test@example.com');
    calls = []; setFetch(reply(200, ok({ delivery_channel: 'email', resend_available_in_seconds: 60 }))); await authApi.requestRecovery({ email: ' A@B.com ' }); assert.deepEqual(JSON.parse(calls[0].body!), { email: 'a@b.com' });
    calls = []; setFetch(reply(200, bsession())); await authApi.exchangeProvider({ provider: 'facebook', provider_token: 'T' }); assert.deepEqual(JSON.parse(calls[0].body!), { provider: 'facebook', identity_token: 'T', platform: 'android' });
  });
  await test('session restore: gửi refresh token, lưu NGAY cặp token xoay vòng mới', async () => {
    await t.saveTokenPair({ accessToken: 'OLD', refreshToken: 'R0', expiresIn: 900 });
    setFetch(reply(200, { ...bsession({ first_setup_completed: true }), data: { ...bsession().data, session: { access_token: 'ACC2', refresh_token: 'R1', expires_in: 900 } } }));
    const r = await authApi.getSession(); // chưa có cache → restore
    assert.equal(calls[0].url, BASE + '/auth/session/restore'); assert.deepEqual(JSON.parse(calls[0].body!), { refresh_token: 'R0', device_id: await deviceIdService.get() });
    assert.equal(r.session?.token, 'ACC2'); const pair = await t.getTokenPair(); assert.equal(pair?.accessToken, 'ACC2'); assert.equal(pair?.refreshToken, 'R1');
  });
  await test('SESSION_REVOKED khi làm mới: xóa token, trả null; lỗi mạng: giữ token', async () => {
    await t.saveTokenPair({ accessToken: 'OLD', refreshToken: 'R0', expiresIn: 900 });
    setFetch(reply(401, errBody('SESSION_REVOKED'))); assert.equal(await refreshAccessToken(), null); assert.equal(await t.getRefreshToken(), null); assert.equal(await t.getAccessToken(), null);
    await t.saveTokenPair({ accessToken: 'OLD', refreshToken: 'R0', expiresIn: 900 });
    setFetch(async () => { throw new TypeError('x'); }); await fail(refreshAccessToken()); assert.equal(await t.getRefreshToken(), 'R0');
    assert.equal(toAuthErrorMessage(new ApiError('SESSION_REVOKED', 401), 'general'), 'Phiên đăng nhập đã hết hạn');
  });
  await test('401 khi gọi API cần phiên: làm mới rồi gửi lại cùng Idempotency-Key với token mới (chỉ một lần)', async () => {
    await t.saveTokenPair({ accessToken: 'OLD', refreshToken: 'R0', expiresIn: 900 }); apiClient.setTokenRefresher(refreshAccessToken);
    let handler = 0; apiClient.setUnauthorizedHandler(() => handler++);
    setFetch(async (url: string, init: any) => {
      calls.push({ url, method: init.method, headers: init.headers, body: init.body });
      const send = (status: number, body: unknown) => ({ status, ok: status < 300, headers: { get: () => null }, text: async () => JSON.stringify(body) });
      if (url.endsWith('/auth/session/restore')) return send(200, { ...bsession(), data: { ...bsession().data, session: { access_token: 'NEW', refresh_token: 'R1', expires_in: 900 } } });
      return init.headers.Authorization === 'Bearer NEW' ? send(201, ok({ schedule_id: 's1' })) : send(401, errBody('AUTH_REQUIRED'));
    });
    const res = await apiClient.post<{ schedule_id: string }>('/profiles/p/medication-schedules', { a: 1 }, { requiresAuth: true, accessToken: 'OLD', idempotencyKey: 'KEY-1' });
    assert.equal(res.schedule_id, 's1'); assert.equal(handler, 0); assert.equal(calls.length, 3);
    assert.equal(calls[2].headers['Idempotency-Key'], 'KEY-1'); assert.equal(calls[2].headers.Authorization, 'Bearer NEW'); assert.equal(await t.getAccessToken(), 'NEW');
  });
  await test('nhiều request cùng 401 chỉ làm mới một lần (không dùng lại refresh token cũ)', async () => {
    await t.saveTokenPair({ accessToken: 'OLD', refreshToken: 'R0', expiresIn: 900 }); apiClient.setTokenRefresher(refreshAccessToken);
    let restores = 0;
    setFetch(async (url: string, init: any) => {
      const send = (status: number, body: unknown) => ({ status, ok: status < 300, headers: { get: () => null }, text: async () => JSON.stringify(body) });
      if (url.endsWith('/auth/session/restore')) { restores++; await new Promise((r) => setTimeout(r, 20)); return send(200, { ...bsession(), data: { ...bsession().data, session: { access_token: 'NEW', refresh_token: 'R1', expires_in: 900 } } }); }
      return init.headers.Authorization === 'Bearer NEW' ? send(200, ok({ ok: 1 })) : send(401, errBody('AUTH_REQUIRED'));
    });
    await Promise.all([1, 2, 3].map(() => apiClient.get('/profiles/p/medication-schedules', { requiresAuth: true, accessToken: 'OLD' })));
    assert.equal(restores, 1);
  });
  await test('không làm mới được: gọi handler hết phiên, ném lỗi 401', async () => {
    await t.saveTokenPair({ accessToken: 'OLD', refreshToken: 'R0', expiresIn: 900 }); apiClient.setTokenRefresher(refreshAccessToken);
    let handler = 0; apiClient.setUnauthorizedHandler(() => handler++);
    setFetch(async (url: string) => reply(401, errBody(url.endsWith('/auth/session/restore') ? 'SESSION_EXPIRED' : 'AUTH_REQUIRED'))(url, {}));
    const e = await fail(apiClient.get('/x', { requiresAuth: true, accessToken: 'OLD' })); assert.equal(e.httpStatus, 401); assert.equal(handler, 1); assert.equal(await t.getAccessToken(), null);
  });
  await test('đăng xuất: DELETE /auth/session kèm refresh token, không làm mới phiên, chỉ chờ ngắn; all_devices tùy chọn', async () => {
    await t.saveTokenPair({ accessToken: 'ACC1', refreshToken: 'REF1', expiresIn: 900 }); let handler = 0; apiClient.setUnauthorizedHandler(() => handler++); apiClient.setTokenRefresher(refreshAccessToken);
    setFetch(reply(200, ok({ logged_out_at: '2026-11-26T10:20:00Z' }))); await authApi.logout();
    const c = calls[0]; assert.equal(c.method, 'DELETE'); assert.equal(c.url, BASE + '/auth/session'); assert.equal(c.headers.Authorization, 'Bearer ACC1'); assert.equal(c.headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(c.body!), { refresh_token: 'REF1', all_devices: false });
    calls = []; setFetch(reply(200, ok({}))); await authApi.logout({ allDevices: true }); assert.deepEqual(JSON.parse(calls[0].body!), { refresh_token: 'REF1', all_devices: true });
    // phiên đã hết hạn (401): không gọi session/restore, không báo hết phiên, vẫn ném lỗi để authService bỏ qua và dọn local
    calls = []; setFetch(reply(401, errBody('SESSION_EXPIRED')));
    const e = await fail(authApi.logout()); assert.equal(e.httpStatus, 401); assert.equal(calls.length, 1); assert.equal(handler, 0);
    // mất mạng: lỗi, không treo
    setFetch(async () => { throw new TypeError('x'); }); assert.equal((await fail(authApi.logout())).code, CLIENT_ERROR.network);
    // không có phiên: không gọi mạng
    await t.clearTokens(); calls = []; setFetch(reply(200, ok({}))); await authApi.logout(); assert.equal(calls.length, 0);
  });
  await test('lỗi backend { success:false, error:{code,message} } và 429 Retry-After', async () => {
    setFetch(reply(401, errBody('INVALID_CREDENTIALS', 'Unable to log in.'))); const e = await fail(authApi.login({ email: 'a', password: 'b' }));
    assert.equal(e.code, 'INVALID_CREDENTIALS'); assert.equal(e.serverMessage, 'Unable to log in.'); assert.equal(toAuthErrorMessage(e, 'login'), 'Email hoặc mật khẩu không đúng');
    setFetch(reply(403, errBody('ACCOUNT_DISABLED'))); assert.equal(toAuthErrorMessage(await fail(authApi.login({ email: 'a', password: 'b' })), 'login'), 'Tài khoản đã bị khóa');
    setFetch(reply(429, errBody('RATE_LIMITED'), { 'Retry-After': '30' })); const r = await fail(authApi.login({ email: 'a', password: 'b' })); assert.equal(r.retryAfterSeconds, 30);
  });
  await test('cold start: request đầu timeout 60 giây, sau khi có response thì timeout thường', async () => {
    let seen = 0; const realSet = globalThis.setTimeout; (globalThis as any).setTimeout = (f: any, ms: number, ...a: any[]) => { if (ms >= 15000) seen = ms; return realSet(f, ms, ...a); };
    try { setFetch(reply(200, ok({}))); await apiClient.get('/a'); await apiClient.get('/b'); } finally { (globalThis as any).setTimeout = realSet; }
    assert.ok(seen === 15000 || seen === 60000, String(seen));
  });
  await test('204 không nội dung (đăng xuất) → undefined', async () => {
    await t.saveAccessToken('TKN'); setFetch(reply(204, undefined)); assert.equal(await authApi.logout(), undefined);
  });
  await test('lỗi envelope phẳng: code, request_id, fields, httpStatus', async () => {
    setFetch(reply(422, { code: 'VALIDATION_FAILED', request_id: 'req_1', fields: { reported_taken_at: 'INVALID_DATETIME' } }));
    const e = await fail(authApi.login({ email: 'a', password: 'b' }));
    assert.ok(e instanceof ApiError); assert.equal(e.code, 'VALIDATION_FAILED'); assert.equal(e.httpStatus, 422); assert.equal(e.requestId, 'req_1'); assert.deepEqual(e.fields, { reported_taken_at: 'INVALID_DATETIME' });
  });
  await test('lỗi envelope lồng { error: {...} } và 429 Retry-After', async () => {
    setFetch(reply(429, { error: { code: 'RATE_LIMITED', request_id: 'req_2' } }, { 'Retry-After': '30' }));
    const e = await fail(authApi.login({ email: 'a', password: 'b' }));
    assert.equal(e.code, 'RATE_LIMITED'); assert.equal(e.requestId, 'req_2'); assert.equal(e.retryAfterSeconds, 30);
    assert.equal(toAuthErrorMessage(e, 'login'), 'Bạn thử quá nhiều lần, vui lòng thử lại sau');
  });
  await test('map thông báo theo HTTP status và ngữ cảnh', async () => {
    const msg = async (status: number, ctx: any, code = 'X') => { setFetch(reply(status, { code })); return toAuthErrorMessage(await fail(authApi.login({ email: 'a', password: 'b' })), ctx); };
    assert.equal(await msg(401, 'login'), 'Email hoặc mật khẩu không đúng');
    assert.equal(await msg(403, 'login', 'ACCESS_DENIED'), 'Tài khoản đã bị khóa');
    assert.equal(await msg(409, 'register'), 'Email đã được sử dụng');
    assert.equal(await msg(422, 'verifyEmail', 'VALIDATION_FAILED'), 'Mã xác nhận không đúng');
    assert.equal(await msg(500, 'login'), 'Đã xảy ra lỗi');
  });
  await test('401 ở API cần phiên gọi handler; 401 của login thì không', async () => {
    let n = 0; apiClient.setUnauthorizedHandler(() => n++); await t.saveAccessToken('TKN');
    setFetch(reply(401, { code: 'AUTH_REQUIRED' }));
    assert.equal((await fail(apiClient.get('/profiles', { requiresAuth: true, accessToken: 'TKN' }))).code, 'AUTH_REQUIRED'); assert.equal(n, 1);
    await fail(authApi.login({ email: 'a', password: 'b' })); assert.equal(n, 1);
  });
  await test('không có token mà gọi API cần phiên: AUTH_REQUIRED, không gọi mạng', async () => {
    let n = 0; apiClient.setUnauthorizedHandler(() => n++); setFetch(reply(200, {}));
    const e = await fail(apiClient.get('/profiles', { requiresAuth: true, accessToken: null })); assert.equal(e.code, 'AUTH_REQUIRED'); assert.equal(e.httpStatus, 401); assert.equal(calls.length, 0); assert.equal(n, 1);
  });
  await test('mất mạng → NETWORK_ERROR (không lộ lỗi gốc); timeout → TIMEOUT_ERROR', async () => {
    setFetch(async () => { throw new TypeError('Network request failed https://secret'); });
    const e = await fail(authApi.login({ email: 'a', password: 'b' })); assert.equal(e.code, 'NETWORK_ERROR'); assert.ok(e.isClientError); assert.ok(!e.message.includes('secret'));
    setFetch((_u: string, init: any) => new Promise((_r, rej) => init.signal.addEventListener('abort', () => rej(new Error('aborted')))));
    assert.equal((await fail(apiClient.post('/x', {}, { timeoutMs: 50 }))).code, 'TIMEOUT_ERROR');
  });
  await test('response không phải JSON → UNKNOWN_ERROR', async () => {
    setFetch(reply(502, '<html>Bad gateway</html>')); const e = await fail(authApi.login({ email: 'a', password: 'b' })); assert.equal(e.code, 'UNKNOWN_ERROR'); assert.equal(e.httpStatus, 502);
    setFetch(reply(200, '<html>')); assert.equal((await fail(authApi.login({ email: 'a', password: 'b' }))).code, 'UNKNOWN_ERROR');
  });
  await test('Idempotency-Key và query', async () => {
    setFetch(reply(200, {})); const k = createIdempotencyKey(); assert.match(k, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    await apiClient.post('/x', { a: 1 }, { idempotencyKey: k }); assert.equal(calls[0].headers['Idempotency-Key'], k);
    await apiClient.get('/profiles/pr_1/today', { query: { date: '2026-11-12', skip: undefined } }); assert.equal(calls[1].url, BASE + '/profiles/pr_1/today?date=2026-11-12');
  });
  await test('không log token', async () => {
    const logs: string[] = []; const o = { l: console.log, w: console.warn, e: console.error };
    console.log = console.warn = console.error = (...a: unknown[]) => void logs.push(a.join(' '));
    try { await t.saveAccessToken('TOPSECRET'); setFetch(reply(401, { code: 'AUTH_REQUIRED' })); await fail(apiClient.get('/p', { requiresAuth: true, accessToken: 'TOPSECRET' })); setFetch(async () => { throw new TypeError('x'); }); await fail(apiClient.get('/p', { requiresAuth: true, accessToken: 'TOPSECRET' })); }
    finally { console.log = o.l; console.warn = o.w; console.error = o.e; }
    assert.ok(!logs.join(' ').includes('TOPSECRET'));
  });
  console.log(out.join('\n')); process.exit(out.some((x) => x.startsWith('FAIL')) ? 1 : 0);
})();
