import { ApiError } from '../../../services/apiClient';
import { authApi, authApiMock } from '../api';
import type { AuthUser } from '../types';
import { AUTH_USE_MOCK } from '../utils/demoConfig';
import { buildUser } from '../utils/sessionMapper';
import { profilePreferenceService } from './profilePreferenceService';
import { tokenStorageService } from './tokenStorageService';

const api = AUTH_USE_MOCK ? authApiMock : authApi;

/** Tải phiên hiện tại: GET /session và GET /profiles (hồ sơ được truy cập). */
export async function loadCurrentUser(): Promise<AuthUser> {
  const [session, profiles] = await Promise.all([api.getSession(), api.listProfiles()]);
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
    if (!(await tokenStorageService.hasToken())) return null;
    try {
      return await loadCurrentUser();
    } catch (error) {
      if (error instanceof ApiError && error.httpStatus === 401) await tokenStorageService.clearTokens();
      return null;
    }
  },

  /** Xóa toàn bộ token đã lưu. User context và state do store reset. */
  async clearSession(): Promise<void> {
    await tokenStorageService.clearSession();
  },
};
