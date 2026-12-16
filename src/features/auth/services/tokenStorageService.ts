import * as SecureStore from 'expo-secure-store';
import { GROUP_BACKEND } from '../utils/demoConfig';
import { API_BASE_URL } from '../../../constants/api';
import type { AuthToken } from '../types';

// Token chỉ được lưu bằng Expo SecureStore (SEC-001). KHÔNG dùng AsyncStorage, KHÔNG log token (SEC-002).
// Isolate group sessions by server URL; never send demo/Node/local tokens to another backend.
const groupSuffix = GROUP_BACKEND ? '_GROUP_' + [...API_BASE_URL].map(c => c.codePointAt(0)!.toString(16)).join('_') : '';
export const TOKEN_KEYS = {
  accessToken: 'AUTH_ACCESS_TOKEN' + groupSuffix,
  refreshToken: 'AUTH_REFRESH_TOKEN' + groupSuffix,
  expiresIn: 'AUTH_EXPIRES_IN' + groupSuffix,
} as const;

// Key của phiên bản trước (lưu cả token trong một JSON), xóa đi để không để sót token cũ.
const LEGACY_KEYS = GROUP_BACKEND ? [] : ['healmata.auth.token'];

/** Lỗi khi ghi vào Secure Storage. Message không chứa giá trị token. */
export class TokenStorageError extends Error {
  constructor(message = 'Không thể lưu token vào Secure Storage') {
    super(message);
    this.name = 'TokenStorageError';
  }
}

async function write(key: string, value: string): Promise<void> {
  if (!value) throw new TokenStorageError('Token rỗng, không thể lưu');
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Không đưa lỗi gốc vào message để tránh lộ dữ liệu.
    throw new TokenStorageError();
  }
}

async function read(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    console.warn('[tokenStorage] Không đọc được Secure Storage');
    return null;
  }
}

async function remove(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    console.warn('[tokenStorage] Không xóa được một key trong Secure Storage');
  }
}

/**
 * Lưu, đọc, xóa Access Token, Refresh Token và Token Expiry.
 * Auth Store, Session Service và API Client đọc token qua service này.
 * - Nhóm save: lỗi SecureStore sẽ ném TokenStorageError để login/register không âm thầm thành công mà không lưu được phiên.
 * - Nhóm get và clear: lỗi SecureStore không làm crash app (get trả về null, clear vẫn chạy tiếp).
 */
export const tokenStorageService = {
  async saveAccessToken(accessToken: string): Promise<void> {
    await write(TOKEN_KEYS.accessToken, accessToken);
  },

  async saveRefreshToken(refreshToken: string): Promise<void> {
    await write(TOKEN_KEYS.refreshToken, refreshToken);
  },

  async saveExpiresIn(expiresIn: number): Promise<void> {
    await write(TOKEN_KEYS.expiresIn, String(expiresIn));
  },

  async getAccessToken(): Promise<string | null> {
    return read(TOKEN_KEYS.accessToken);
  },

  async getRefreshToken(): Promise<string | null> {
    return read(TOKEN_KEYS.refreshToken);
  },

  async getExpiresIn(): Promise<number | null> {
    const raw = await read(TOKEN_KEYS.expiresIn);
    const value = raw === null ? NaN : Number(raw);
    return Number.isFinite(value) ? value : null;
  },

  /** Lưu cả cặp token. Nếu một bước lỗi thì xóa phần đã lưu để không để phiên nửa vời. */
  async saveTokenPair(token: AuthToken): Promise<void> {
    try {
      await write(TOKEN_KEYS.accessToken, token.accessToken);
      await write(TOKEN_KEYS.refreshToken, token.refreshToken);
      await write(TOKEN_KEYS.expiresIn, String(token.expiresIn));
    } catch (error) {
      await tokenStorageService.clearTokens();
      throw error;
    }
  },

  /** Trả về null nếu thiếu access token hoặc refresh token. */
  async getTokenPair(): Promise<AuthToken | null> {
    const [accessToken, refreshToken, expiresIn] = await Promise.all([
      read(TOKEN_KEYS.accessToken),
      read(TOKEN_KEYS.refreshToken),
      tokenStorageService.getExpiresIn(),
    ]);
    if (!accessToken || !refreshToken) return null;
    return { accessToken, refreshToken, expiresIn: expiresIn ?? 0 };
  },

  async hasToken(): Promise<boolean> {
    return !!(await read(TOKEN_KEYS.accessToken));
  },

  /** Xóa Access Token, Refresh Token, Token Expiry (và key cũ nếu còn). */
  async clearTokens(): Promise<void> {
    await Promise.all([
      remove(TOKEN_KEYS.accessToken),
      remove(TOKEN_KEYS.refreshToken),
      remove(TOKEN_KEYS.expiresIn),
      ...LEGACY_KEYS.map(remove),
    ]);
  },

  /**
   * Xóa toàn bộ dữ liệu phiên đang lưu trong Secure Storage (SEC-003).
   * Current User, Auth Error và Session State nằm trong Auth Store, store tự reset khi logout/hết phiên.
   */
  async clearSession(): Promise<void> {
    await tokenStorageService.clearTokens();
  },
};
