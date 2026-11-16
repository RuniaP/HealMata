import { apiClient } from '../../../services/apiClient';
import { tokenStorageService } from '../services/tokenStorageService';
import type {
  AcceptedResponse,
  CreateProfileRequest,
  EmailVerificationConfirmRequest,
  EmailVerificationRequest,
  IdentityLinkRequest,
  LoginRequest,
  ProfileDto,
  ProfileListResponse,
  ProviderExchangeRequest,
  RecoveryConfirmRequest,
  RecoveryRequest,
  RegistrationRequest,
  SessionResponse,
} from '../types';

// Đường dẫn theo Backend Handoff, mục 05 · Flow 01 (tiền tố /v1 nằm trong API_BASE_URL).
export const AUTH_ENDPOINTS = {
  session: '/session', // GET kiểm tra phiên (sta01), DELETE đăng xuất (s19)
  login: '/auth/login',
  registrations: '/auth/registrations',
  emailVerifications: '/auth/email-verifications',
  emailVerificationsConfirm: '/auth/email-verifications/confirm',
  recoveries: '/auth/recoveries',
  recoveriesConfirm: '/auth/recoveries/confirm',
  providerExchange: '/auth/provider/exchange',
  identitiesLink: '/auth/identities/link',
  profiles: '/profiles',
} as const;

export type AuthApi = {
  getSession: () => Promise<SessionResponse>;
  login: (body: LoginRequest) => Promise<SessionResponse>;
  register: (body: RegistrationRequest) => Promise<SessionResponse>;
  sendEmailVerification: (body: EmailVerificationRequest) => Promise<AcceptedResponse>;
  confirmEmailVerification: (body: EmailVerificationConfirmRequest) => Promise<SessionResponse>;
  requestRecovery: (body: RecoveryRequest) => Promise<AcceptedResponse>;
  confirmRecovery: (body: RecoveryConfirmRequest) => Promise<void>;
  exchangeProvider: (body: ProviderExchangeRequest) => Promise<SessionResponse>;
  linkIdentity: (body: IdentityLinkRequest) => Promise<SessionResponse>;
  listProfiles: () => Promise<ProfileListResponse>;
  createProfile: (body: CreateProfileRequest) => Promise<ProfileDto>;
  logout: () => Promise<void>;
};

// API cần phiên: GET/DELETE /session, /profiles. Token đọc từ Secure Storage (không qua store hay navigation).
// Giả định: phiên là Bearer token. Nếu backend chốt cookie thì đổi tại apiClient (credentials) và tại đây.
const withSession = async () => ({
  requiresAuth: true as const,
  accessToken: await tokenStorageService.getAccessToken(),
});

export const authApi: AuthApi = {
  getSession: async () => apiClient.get<SessionResponse>(AUTH_ENDPOINTS.session, await withSession()),
  login: (body) => apiClient.post<SessionResponse>(AUTH_ENDPOINTS.login, body),
  register: (body) => apiClient.post<SessionResponse>(AUTH_ENDPOINTS.registrations, body),
  sendEmailVerification: (body) => apiClient.post<AcceptedResponse>(AUTH_ENDPOINTS.emailVerifications, body),
  confirmEmailVerification: (body) =>
    apiClient.post<SessionResponse>(AUTH_ENDPOINTS.emailVerificationsConfirm, body),
  requestRecovery: (body) => apiClient.post<AcceptedResponse>(AUTH_ENDPOINTS.recoveries, body),
  confirmRecovery: async (body) => {
    await apiClient.post<unknown>(AUTH_ENDPOINTS.recoveriesConfirm, body);
  },
  exchangeProvider: (body) => apiClient.post<SessionResponse>(AUTH_ENDPOINTS.providerExchange, body),
  linkIdentity: (body) => apiClient.post<SessionResponse>(AUTH_ENDPOINTS.identitiesLink, body),
  listProfiles: async () => apiClient.get<ProfileListResponse>(AUTH_ENDPOINTS.profiles, await withSession()),
  createProfile: async (body) => apiClient.post<ProfileDto>(AUTH_ENDPOINTS.profiles, body, await withSession()),
  logout: async () => {
    await apiClient.delete<unknown>(AUTH_ENDPOINTS.session, await withSession());
  },
};
