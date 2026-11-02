import type { AuthToken } from '../types';

// TODO: thay bằng expo-secure-store (handoff yêu cầu Secure Storage). Hiện lưu tạm trong bộ nhớ.
let memoryToken: AuthToken | null = null;

export const tokenStorageService = {
  async getToken(): Promise<AuthToken | null> {
    return memoryToken;
  },
  async saveToken(token: AuthToken): Promise<void> {
    memoryToken = token;
  },
  async clearToken(): Promise<void> {
    memoryToken = null;
  },
};
