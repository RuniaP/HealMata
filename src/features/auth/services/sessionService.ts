import { ApiError, apiClient } from '../../../services/apiClient';
import { authApi, authApiMock, refreshAccessToken } from '../api';
import type { AuthUser } from '../types';
import { AUTH_USE_MOCK, GROUP_BACKEND } from '../utils/demoConfig';
import { groupAuthApi } from '../api/groupAuthApi';
import { buildUser } from '../utils/sessionMapper';
import { profilePreferenceService } from './profilePreferenceService';
import { tokenStorageService } from './tokenStorageService';

const api = AUTH_USE_MOCK ? authApiMock : GROUP_BACKEND ? groupAuthApi : authApi;

// Backend thật: access token sống 900 giây, apiClient tự làm mới bằng refresh token khi gặp 401.
if (!AUTH_USE_MOCK) apiClient.setTokenRefresher(refreshAccessToken);

/** Tải phiên hiện tại: GET /session và GET /profiles (hồ sơ được truy cập). */
export async function loadCurrentUser(): Promise<AuthUser> {
  // Tuần tự: với backend thật, getSession ghi nhớ tài khoản để listProfiles dùng khi server chưa có /profiles.
  const session = await api.getSession();
  const profiles = await api.listProfiles();
  const preferred = await profilePreferenceService.getActiveProfileId(session.account.account_id);
  return buildUser(session, profiles.items, preferred);
}

export const sessionService = {
  /**
   * Splash (sta01): có token thì GET /session.
   * - 401: phiên không hợp lệ → xóa token, trả null.
   * - Mất mạng, timeout hoặc lỗi server: GIỮ token (lần mở sau thử lại), trả null để vào màn đăng nhập.
   */
  async restoreSession(): Promise<AuthUser | null> {
    // Backend trên Render có thể đang "ngủ": đánh thức sớm, không chờ kết quả.
    if (!AUTH_USE_MOCK) void authApi.health().catch(() => undefined);
    if (!(await tokenStorageService.hasToken())) return null;
    try {
      return await loadCurrentUser();
    } catch (error) {
      // 401 (hết phiên hoặc SESSION_REVOKED): xóa token. Lỗi mạng/timeout/server: giữ token, lần mở sau thử lại.
      if (error instanceof ApiError && (error.httpStatus === 401 || (GROUP_BACKEND && error.httpStatus === 403))) await tokenStorageService.clearTokens();
      return null;
    }
  },

  /** Xóa toàn bộ token đã lưu. User context và state do store reset. */
  async clearSession(): Promise<void> {
    await tokenStorageService.clearSession();
  },
};
