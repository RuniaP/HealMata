import { authApi } from '../api';
import type { AuthToken, LoginRequest, RegisterRequest } from '../types';
import { tokenStorageService } from './tokenStorageService';
import { sessionService } from './sessionService';

// TODO: hoàn thiện luồng login/register: validate → API → lưu token → GET /me.
export const authService = {
  async login(body: LoginRequest): Promise<AuthToken> {
    const token = await authApi.login(body);
    await tokenStorageService.saveToken(token);
    return token;
  },
  async register(body: RegisterRequest): Promise<AuthToken> {
    const token = await authApi.register(body);
    await tokenStorageService.saveToken(token);
    return token;
  },
  async logout(): Promise<void> {
    await sessionService.clearSession();
  },
};
