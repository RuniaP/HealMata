import * as SecureStore from 'expo-secure-store';
import { ApiError } from '../../../services/apiClient';
import { tokenStorageService } from '../services/tokenStorageService';
import type { AccountDto, NextStep, ProfileDto, SessionResponse } from '../types';
import { DEMO_ACCOUNT, DEMO_VERIFICATION_CODE } from '../utils/demoConfig';
import type { AuthApi } from './authApi';

// API giả lập có cùng hình dạng với Backend Handoff, dùng khi chưa có backend (AUTH_USE_MOCK = true).
// Quy ước test: tài khoản demo (DEMO_ACCOUNT); mã xác minh/khôi phục DEMO_VERIFICATION_CODE;
//   email chứa "locked" → 403, "ratelimit" → 429, "network" → lỗi mạng, "timeout" → quá thời gian, mật khẩu "wrongpass" → 401.
export const MOCK_DELAY_MS = 400;
const wait = (ms = MOCK_DELAY_MS) => new Promise<void>((r) => setTimeout(r, ms));

type MockAccount = { account_id: string; email: string; display_name: string; password: string; verified: boolean };
type MockDb = { accounts: Record<string, MockAccount>; profiles: Record<string, ProfileDto[]> };

const DB_KEY = 'MOCK_AUTH_DB';
const TOKEN_PREFIX = 'mock-session:';
const DEMO_ID = 'acc_test_mai';

const seedDb = (): MockDb => ({
  accounts: {
    [DEMO_ACCOUNT.email]: {
      account_id: DEMO_ID,
      email: DEMO_ACCOUNT.email,
      display_name: DEMO_ACCOUNT.fullName,
      password: DEMO_ACCOUNT.password,
      verified: true,
    },
  },
  profiles: {
    [DEMO_ID]: [
      { profile_id: 'pr_test_mai', display_name: DEMO_ACCOUNT.fullName, timezone: 'Asia/Ho_Chi_Minh' },
      // Hồ sơ thứ hai để thử đổi qua lại (prototype: "Mẹ · Ngọc Mai"). Có lịch thuốc riêng trong medication mockDb.
      { profile_id: 'pr_test_lan', display_name: 'Mẹ · Bà Lan', timezone: 'Asia/Ho_Chi_Minh' },
    ],
  },
});

let dbCache: MockDb | null = null;
async function db(): Promise<MockDb> {
  if (dbCache) return dbCache;
  let loaded: MockDb | null = null;
  try {
    const raw = await SecureStore.getItemAsync(DB_KEY);
    loaded = raw ? (JSON.parse(raw) as MockDb) : null;
  } catch {
    loaded = null;
  }
  const seed = seedDb();
  dbCache = loaded ? { accounts: { ...loaded.accounts, ...seed.accounts }, profiles: { ...loaded.profiles, ...seed.profiles } } : seed;
  return dbCache;
}
async function persist() {
  try {
    if (dbCache) await SecureStore.setItemAsync(DB_KEY, JSON.stringify(dbCache));
  } catch {
    // mock: bỏ qua nếu không lưu được
  }
}

const toAccountDto = (a: MockAccount): AccountDto => ({
  account_id: a.account_id,
  email: a.email,
  display_name: a.display_name,
  status: 'ACTIVE',
  email_verified: a.verified,
});

async function sessionFor(a: MockAccount, withToken: boolean): Promise<SessionResponse> {
  const store = await db();
  let next: NextStep | null = null;
  if (!a.verified) next = 'VERIFY_EMAIL';
  else if ((store.profiles[a.account_id] ?? []).length === 0) next = 'SETUP_PROFILE';
  return {
    account: toAccountDto(a),
    session: a.verified && withToken ? { token: TOKEN_PREFIX + a.account_id, expires_at: null } : null,
    next_step: next,
  };
}

async function currentAccount(): Promise<MockAccount> {
  const token = await tokenStorageService.getAccessToken();
  if (!token?.startsWith(TOKEN_PREFIX)) throw new ApiError('AUTH_REQUIRED', 401);
  const id = token.slice(TOKEN_PREFIX.length);
  const account = Object.values((await db()).accounts).find((a) => a.account_id === id);
  if (!account) throw new ApiError('AUTH_REQUIRED', 401);
  return account;
}

function failForSpecialEmail(email: string) {
  const e = email.toLowerCase();
  if (e.includes('network')) throw new ApiError('NETWORK_ERROR');
  if (e.includes('timeout')) throw new ApiError('TIMEOUT_ERROR');
  if (e.includes('ratelimit')) throw new ApiError('RATE_LIMITED', 429, { retryAfterSeconds: 30 });
}

export const authApiMock: AuthApi = {
  async getSession() {
    await wait(200);
    return sessionFor(await currentAccount(), false);
  },

  async login({ email, password }) {
    await wait();
    failForSpecialEmail(email);
    const key = email.trim().toLowerCase();
    if (key.includes('locked')) throw new ApiError('ACCESS_DENIED', 403);
    const account = (await db()).accounts[key];
    if (!account || account.password !== password || password === 'wrongpass') throw new ApiError('AUTH_REQUIRED', 401);
    return sessionFor(account, true);
  },

  async register({ email, password, display_name }) {
    await wait();
    failForSpecialEmail(email);
    const key = email.trim().toLowerCase();
    const store = await db();
    if (store.accounts[key]?.verified || key.includes('exists')) throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
    const account: MockAccount = {
      account_id: `acc_${Date.now().toString(36)}`,
      email: key,
      display_name,
      password,
      verified: false,
    };
    store.accounts[key] = account;
    await persist();
    return sessionFor(account, false);
  },

  async sendEmailVerification({ email }) {
    await wait(200);
    failForSpecialEmail(email);
    return { accepted: true, resend_after: 60 };
  },

  async confirmEmailVerification({ email, code }) {
    await wait();
    const account = (await db()).accounts[email.trim().toLowerCase()];
    if (!account || code !== DEMO_VERIFICATION_CODE) throw new ApiError('VALIDATION_FAILED', 422, { fields: { code: 'INVALID_CODE' } });
    account.verified = true;
    await persist();
    return sessionFor(account, true);
  },

  async requestRecovery({ email }) {
    await wait();
    failForSpecialEmail(email);
    return { accepted: true, resend_after: 60 }; // thông báo chung, không lộ email có tồn tại hay không
  },

  async confirmRecovery({ email, code, new_password }) {
    await wait();
    const account = (await db()).accounts[email.trim().toLowerCase()];
    if (code !== DEMO_VERIFICATION_CODE || !account) throw new ApiError('VALIDATION_FAILED', 422, { fields: { code: 'INVALID_CODE' } });
    account.password = new_password;
    await persist();
  },

  async exchangeProvider() {
    await wait();
    // Mô phỏng: email của provider trùng tài khoản đã có → phải xác thực lại để liên kết (s26).
    throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
  },

  async linkIdentity({ email, password }) {
    await wait();
    const account = (await db()).accounts[email.trim().toLowerCase()];
    if (!account || account.password !== password) throw new ApiError('AUTH_REQUIRED', 401);
    return sessionFor(account, true);
  },

  async listProfiles() {
    await wait(150);
    const account = await currentAccount();
    return { items: (await db()).profiles[account.account_id] ?? [] };
  },

  async createProfile({ display_name, timezone }) {
    await wait();
    const account = await currentAccount();
    const store = await db();
    const profile: ProfileDto = { profile_id: `pr_${Date.now().toString(36)}`, display_name, timezone };
    store.profiles[account.account_id] = [...(store.profiles[account.account_id] ?? []), profile];
    await persist();
    return profile;
  },

  async logout() {
    await wait(100);
  },
};
