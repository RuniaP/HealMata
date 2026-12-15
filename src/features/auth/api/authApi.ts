import { Platform } from 'react-native';
import { ApiError, apiClient } from '../../../services/apiClient';
import { deviceIdService } from '../services/deviceIdService';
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
import { normalizeEmail } from '../validations/authValidators';
import { HONOR_FIRST_SETUP_FLAG } from '../utils/demoConfig';

// Backend thật: API_HANDOFF_FRONTEND (Flow 01), base URL https://healthmata-api.onrender.com/api/v1.
// Lớp này dịch hợp đồng của backend sang hình dạng nội bộ (SessionResponse, ProfileDto...) để store, service và screen không phải đổi.
export const AUTH_ENDPOINTS = {
  health: '/auth/health',
  signInEmail: '/auth/sign-in/email',
  signInSocial: '/auth/sign-in/social',
  providersLink: '/auth/providers/link',
  sessionRestore: '/auth/session/restore',
  session: '/auth/session',
  recovery: '/auth/recovery',
  registrations: '/auth/registrations',
  emailVerifications: '/auth/email-verifications',
  confirmEmailVerification: '/auth/email-verifications/confirm',
  // Chưa có trong tài liệu backend (giả định, xem docs/auth-api-assumptions.md):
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
  /** DELETE /auth/session: thu hồi phiên (hoặc mọi phiên khi allDevices). Luôn phải dọn phiên local dù gọi này lỗi. */
  logout: (options?: { allDevices?: boolean }) => Promise<void>;
};

// ---- Hình dạng response của backend ----
type BackendSession = {
  session: { access_token: string; refresh_token: string; token_type?: string; expires_in: number };
  user: { id: string; email: string | null; account_status: string; first_setup_completed: boolean; full_name?: string | null };
};
type BackendRecovery = { delivery_channel?: string; resend_available_in_seconds?: number };

const platform = () => (Platform.OS === 'ios' ? 'ios' : 'android');

/** Dịch phiên của backend sang SessionResponse nội bộ. */
export function toSessionResponse(d: BackendSession): SessionResponse {
  return {
    account: {
      account_id: d.user.id,
      email: d.user.email,
      display_name: d.user.full_name ?? null, // registration confirmation may include the name
      status: d.user.account_status === 'active' ? 'ACTIVE' : 'DISABLED',
      email_verified: true, // backend chưa có bước xác minh email; tài khoản đăng nhập được là đã dùng được
    },
    session: {
      token: d.session.access_token,
      refresh_token: d.session.refresh_token,
      expires_in: d.session.expires_in,
      expires_at: new Date(Date.now() + d.session.expires_in * 1000).toISOString(),
    },
    next_step: HONOR_FIRST_SETUP_FLAG && !d.user.first_setup_completed ? 'SETUP_PROFILE' : null,
  };
}

// Phiên gần nhất lấy từ sign-in hoặc session/restore trong lần chạy này. Backend chưa có GET /session nên dùng cache này.
// The registration challenge is kept only in memory; it is NOT a login token.
let pendingRegistration: { email: string; id: string } | null = null;
function registrationIdFor(email: string): string {
  if (!pendingRegistration || pendingRegistration.email !== normalizeEmail(email)) {
    throw new ApiError('REGISTRATION_EXPIRED', 400);
  }
  return pendingRegistration.id;
}
let cachedSession: SessionResponse | null = null;
export const clearLiveSessionCache = () => {
  cachedSession = null;
};

const remember = (res: SessionResponse): SessionResponse => {
  cachedSession = res;
  return res;
};

const notAvailable = (): never => {
  throw new ApiError('FEATURE_NOT_AVAILABLE', 501);
};

// Refresh token xoay vòng: gửi lại token cũ sẽ bị backend coi là bị đánh cắp và thu hồi mọi phiên (SESSION_REVOKED).
// Vì vậy chỉ một lần làm mới chạy tại một thời điểm, và token mới phải được lưu NGAY khi nhận được.
let refreshing: Promise<SessionResponse | null> | null = null;

/** POST /auth/session/restore bằng refresh token đang lưu. Hết phiên hoặc bị thu hồi: xóa token và trả null. */
export function refreshSession(): Promise<SessionResponse | null> {
  if (!refreshing) {
    refreshing = (async () => {
      const refreshToken = await tokenStorageService.getRefreshToken();
      if (!refreshToken) return null;
      try {
        const data = await apiClient.post<BackendSession>(AUTH_ENDPOINTS.sessionRestore, { refresh_token: refreshToken, device_id: await deviceIdService.get() });
        const res = remember(toSessionResponse(data));
        await tokenStorageService.saveTokenPair({
          accessToken: data.session.access_token,
          refreshToken: data.session.refresh_token,
          expiresIn: data.session.expires_in,
        });
        return res;
      } catch (error) {
        // SESSION_EXPIRED / SESSION_REVOKED (401): bắt buộc xóa Secure Storage và về màn đăng nhập.
        if (error instanceof ApiError && error.httpStatus === 401) {
          await tokenStorageService.clearTokens();
          cachedSession = null;
          return null;
        }
        throw error; // lỗi mạng/server: giữ token, lần sau thử lại
      }
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

/** Dùng cho apiClient.setTokenRefresher: trả access token mới hoặc null. */
export const refreshAccessToken = async (): Promise<string | null> => (await refreshSession())?.session?.token ?? null;

const withSession = async () => ({
  requiresAuth: true as const,
  accessToken: await tokenStorageService.getAccessToken(),
});

/** Hồ sơ seed trên backend (API_HANDOFF_FRONTEND, "Dữ liệu Hồ Sơ & Lịch Thuốc Mẫu"), khóa theo mã tài khoản test@example.com. */
export const SEED_ACCOUNT_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
export const SEED_PROFILES: Record<string, ProfileDto[]> = {
  [SEED_ACCOUNT_ID]: [
    { profile_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', display_name: 'Test Patient Mai', timezone: 'Asia/Ho_Chi_Minh' },
    { profile_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a99', display_name: 'Profile B', timezone: 'Asia/Ho_Chi_Minh' },
  ],
};

const login = async (body: LoginRequest) =>
  remember(
    toSessionResponse(
      await apiClient.post<BackendSession>(AUTH_ENDPOINTS.signInEmail, {
        email: normalizeEmail(body.email), // Postgres so sánh email phân biệt hoa thường: gửi dạng đã cắt khoảng trắng và viết thường
        password: body.password,
        device_id: await deviceIdService.get(),
        platform: platform(),
      }),
    ),
  );

export const authApi = {
  /** GET /auth/health: đánh thức server Render đang ngủ. */
  health: async () => {
    await apiClient.get<unknown>(AUTH_ENDPOINTS.health);
  },

  /** Backend chưa có GET /session: dùng phiên vừa đăng nhập, hoặc làm mới bằng refresh token (mở lại app). */
  getSession: async (): Promise<SessionResponse> => {
    if (cachedSession) return cachedSession;
    const res = await refreshSession();
    if (!res) throw new ApiError('AUTH_REQUIRED', 401);
    return res;
  },

  login,

  // Local backend: an account is created only after a successful OTP confirmation.
  register: async (body: RegistrationRequest): Promise<SessionResponse> => {
    if (process.env.EXPO_PUBLIC_BACKEND_FULL !== 'true') return notAvailable();
    const email = normalizeEmail(body.email);
    const d = await apiClient.post<{ registration_id: string; email: string; next_step: 'VERIFY_EMAIL'; resend_after: number }>(
      AUTH_ENDPOINTS.registrations,
      { ...body, email },
      { timeoutMs: 60000 },
    );
    if (!d.registration_id || d.next_step !== 'VERIFY_EMAIL') throw new ApiError('UNKNOWN_ERROR');
    pendingRegistration = { email, id: d.registration_id };
    return {
      // AuthService only reads next_step on this response; no session is saved.
      account: { account_id: d.registration_id, email, display_name: body.display_name, status: 'ACTIVE', email_verified: false },
      session: null,
      next_step: 'VERIFY_EMAIL',
    };
  },
  sendEmailVerification: async (body: EmailVerificationRequest): Promise<AcceptedResponse> => {
    if (process.env.EXPO_PUBLIC_BACKEND_FULL !== 'true') return notAvailable();
    const email = normalizeEmail(body.email);
    return apiClient.post<AcceptedResponse>(AUTH_ENDPOINTS.emailVerifications,
      { email, registration_id: registrationIdFor(email) }, { timeoutMs: 60000 });
  },
  confirmEmailVerification: async (body: EmailVerificationConfirmRequest): Promise<SessionResponse> => {
    if (process.env.EXPO_PUBLIC_BACKEND_FULL !== 'true') return notAvailable();
    const email = normalizeEmail(body.email);
    const d = await apiClient.post<BackendSession>(AUTH_ENDPOINTS.confirmEmailVerification, {
      email, code: body.code.trim(), registration_id: registrationIdFor(email),
      device_id: await deviceIdService.get(), platform: platform(),
    });
    pendingRegistration = null;
    return remember(toSessionResponse(d)); // empty profile list triggers FirstSetup
  },
  // Recovery confirmation remains unchanged; not part of email registration.
  confirmRecovery: async (_body: RecoveryConfirmRequest): Promise<void> => notAvailable(),

  /** POST /auth/recovery: luôn trả thành công như nhau dù email có tồn tại hay không. */
  requestRecovery: async (body: RecoveryRequest): Promise<AcceptedResponse> => {
    const d = await apiClient.post<BackendRecovery>(AUTH_ENDPOINTS.recovery, { email: normalizeEmail(body.email) });
    return { accepted: true, resend_after: d?.resend_available_in_seconds };
  },

  /** POST /auth/sign-in/social. 409 ACCOUNT_LINK_REQUIRED: email đã có tài khoản mật khẩu, phải liên kết. */
  exchangeProvider: async (body: ProviderExchangeRequest) =>
    remember(
      toSessionResponse(
        await apiClient.post<BackendSession>(AUTH_ENDPOINTS.signInSocial, {
          provider: body.provider,
          identity_token: body.provider_token,
          platform: platform(), // tài liệu backend: sign-in/social chỉ có provider, identity_token, platform
        }),
      ),
    ),

  /**
   * Liên kết (s26): đăng nhập tài khoản mật khẩu cũ, rồi POST /auth/providers/link bằng access token vừa nhận.
   * Chỉ khi liên kết thành công mới trả phiên (service sẽ lưu token); lỗi thì không để lại phiên nào.
   */
  linkIdentity: async (body: IdentityLinkRequest) => {
    const res = await login({ email: body.email, password: body.password });
    try {
      await apiClient.post<unknown>(
        AUTH_ENDPOINTS.providersLink,
        { provider: body.provider, identity_token: body.provider_token },
        { requiresAuth: true, accessToken: res.session?.token ?? null },
      );
    } catch (error) {
      cachedSession = null;
      throw error;
    }
    return res;
  },

  /**
   * GET /profiles chưa có trong tài liệu backend. Trong CSDL, mã hồ sơ (profiles.id) KHÁC mã tài khoản nên không suy ra được từ tài khoản.
   * Nếu server trả 404 thì chỉ dùng các hồ sơ seed đã được tài liệu liệt kê cho tài khoản mẫu; tài khoản khác không có hồ sơ nào
   * (app đưa vào màn thiết lập, và tạo hồ sơ báo "chưa được máy chủ hỗ trợ" cho đến khi backend có /profiles).
   */
  listProfiles: async (): Promise<ProfileListResponse> => {
    try {
      const r = await apiClient.get<ProfileListResponse | ProfileDto[]>(AUTH_ENDPOINTS.profiles, await withSession());
      return Array.isArray(r) ? { items: r } : r;
    } catch (error) {
      if (error instanceof ApiError && (error.httpStatus === 404 || error.httpStatus === 405) && cachedSession) {
        return { items: SEED_PROFILES[cachedSession.account.account_id] ?? [] };
      }
      throw error;
    }
  },

  createProfile: async (body: CreateProfileRequest): Promise<ProfileDto> => {
    try {
      return await apiClient.post<ProfileDto>(AUTH_ENDPOINTS.profiles, body, await withSession());
    } catch (error) {
      if (error instanceof ApiError && (error.httpStatus === 404 || error.httpStatus === 405)) throw new ApiError('FEATURE_NOT_AVAILABLE', 501);
      throw error;
    }
  },

  /**
   * Đăng xuất: DELETE /auth/session kèm refresh token (Bearer là access token hiện tại). Không làm mới phiên khi 401 và chỉ chờ ngắn
   * để không treo màn hình khi mất mạng. Bộ nhớ phiên của lần chạy này luôn bị xóa; authService luôn xóa token local dù gọi này lỗi.
   */
  logout: async (options: { allDevices?: boolean } = {}): Promise<void> => {
    const [accessToken, refreshToken] = await Promise.all([tokenStorageService.getAccessToken(), tokenStorageService.getRefreshToken()]);
    clearLiveSessionCache();
    if (!accessToken) return;
    await apiClient.delete<unknown>(
      AUTH_ENDPOINTS.session,
      { requiresAuth: true, accessToken, noRefresh: true, timeoutMs: 8000 },
      { refresh_token: refreshToken ?? '', all_devices: options.allDevices === true },
    );
  },
} satisfies AuthApi & { health: () => Promise<void> };
