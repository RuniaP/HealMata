import type { AuthStatus } from '../types';
import { tokenStorageService } from './tokenStorageService';

export const sessionService = {
  /** SR-001: load token, gọi /me, trả về trạng thái xác thực. TODO: gọi authApi.me(). */
  async restoreSession(): Promise<AuthStatus> {
    const token = await tokenStorageService.getToken();
    return token ? 'AUTHENTICATED' : 'UNAUTHENTICATED';
  },
  /** SR-003: xóa token (và user context, cache khi có) khi logout hoặc hết phiên. */
  async clearSession(): Promise<void> {
    await tokenStorageService.clearToken();
  },
};
