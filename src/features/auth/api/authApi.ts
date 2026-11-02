import type { AuthToken, AuthUser, LoginRequest, RegisterRequest } from '../types';

// Endpoint theo DEV-HANDOFF-001. Chưa gọi API thật trong task này.
export const AUTH_ENDPOINTS = {
  register: '/auth/register',
  login: '/auth/login',
  me: '/auth/me',
  forgotPassword: '/auth/forgot-password',
  verifyResetOtp: '/auth/verify-reset-otp',
  resetPassword: '/auth/reset-password',
  socialLogin: '/auth/social-login',
  refreshToken: '/auth/refresh-token',
  logout: '/auth/logout',
} as const;

const notImplemented = (name: string): Promise<never> =>
  Promise.reject(new Error(`authApi.${name} chưa được cài đặt`));

export const authApi = {
  register: (_body: RegisterRequest): Promise<AuthToken> => notImplemented('register'),
  login: (_body: LoginRequest): Promise<AuthToken> => notImplemented('login'),
  me: (): Promise<AuthUser> => notImplemented('me'),
  forgotPassword: (_identifier: string): Promise<{ resetRequestId: string }> => notImplemented('forgotPassword'),
  verifyResetOtp: (_resetRequestId: string, _otp: string): Promise<{ resetToken: string }> =>
    notImplemented('verifyResetOtp'),
  resetPassword: (_resetToken: string, _password: string): Promise<void> => notImplemented('resetPassword'),
  socialLogin: (_provider: string, _providerToken: string): Promise<AuthToken> => notImplemented('socialLogin'),
  refreshToken: (_refreshToken: string): Promise<AuthToken> => notImplemented('refreshToken'),
  logout: (): Promise<void> => notImplemented('logout'),
};
