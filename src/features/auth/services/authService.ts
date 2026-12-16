import { authApi, authApiMock } from '../api';
import type {
  AuthUser,
  CreateProfileRequest,
  EmailVerificationConfirmRequest,
  IdentityLinkRequest,
  LoginRequest,
  ProfileDto,
  RecoveryConfirmRequest,
  RegistrationRequest,
  SessionResponse,
} from '../types';
import { AUTH_USE_MOCK, GROUP_BACKEND } from '../utils/demoConfig';
import { groupAuthApi } from '../api/groupAuthApi';
import { sessionService, loadCurrentUser } from './sessionService';
import { tokenStorageService } from './tokenStorageService';

const api = AUTH_USE_MOCK ? authApiMock : GROUP_BACKEND ? groupAuthApi : authApi;

/** Kết quả một luồng xác thực: đã có phiên (vào app) hoặc server yêu cầu xác minh email (gate). */
export type AuthFlowResult = { status: 'AUTHENTICATED'; user: AuthUser } | { status: 'VERIFY_EMAIL'; email: string } | { status: 'EMAIL_VERIFIED'; email: string };

/**
 * Xử lý response có phiên: nếu server đặt gate VERIFY_EMAIL thì chưa vào app.
 * Ngược lại lưu token vào Secure Storage rồi tải user. Nếu tải user lỗi thì xóa token (không để phiên nửa vời).
 */
async function completeSession(res: SessionResponse, email: string): Promise<AuthFlowResult> {
  if (res.next_step === 'EMAIL_VERIFIED') return { status: 'EMAIL_VERIFIED', email };
  if (res.next_step === 'VERIFY_EMAIL') return { status: 'VERIFY_EMAIL', email };
  const token = res.session?.token;
  if (!token) throw new Error('Response không có phiên đăng nhập');
  const refreshToken = res.session?.refresh_token;
  if (refreshToken) {
    await tokenStorageService.saveTokenPair({ accessToken: token, refreshToken, expiresIn: res.session?.expires_in ?? 0 });
  } else {
    await tokenStorageService.saveAccessToken(token);
  }
  try {
    return { status: 'AUTHENTICATED', user: await loadCurrentUser() };
  } catch (error) {
    await tokenStorageService.clearTokens();
    throw error;
  }
}

export const authService = {
  api,

  login: async (body: LoginRequest) => completeSession(await api.login(body), body.email),

  register: async (body: RegistrationRequest) => completeSession(await api.register(body), body.email),

  /** Xác minh email xong server cấp phiên (và gate SETUP_PROFILE nếu chưa có hồ sơ). */
  confirmEmail: async (body: EmailVerificationConfirmRequest) =>
    completeSession(await api.confirmEmailVerification(body), body.email),

  /** Liên kết đăng nhập xã hội: xác thực lại tài khoản cùng email rồi nhận phiên (s26). */
  linkIdentity: async (body: IdentityLinkRequest) => completeSession(await api.linkIdentity(body), body.email),

  sendEmailVerification: (email: string) => api.sendEmailVerification({ email }),

  /** Khôi phục: phản hồi chung, không cho biết email có tồn tại hay không. */
  requestRecovery: (email: string) => api.requestRecovery({ email }),

  /** Xác nhận khôi phục bằng mã và mật khẩu mới trong một bước. Xong phải đăng nhập lại (NR-04). */
  confirmRecovery: (body: RecoveryConfirmRequest) => api.confirmRecovery(body),

  /** Thiết lập hồ sơ lần đầu (s03). */
  createProfile: (body: CreateProfileRequest): Promise<ProfileDto> => api.createProfile(body),

  /** Đăng xuất (s19): DELETE /session nếu có phiên (bỏ qua lỗi), luôn xóa token local. */
  async logout(): Promise<void> {
    if (await tokenStorageService.hasToken()) {
      try {
        await api.logout();
      } catch {
        // lỗi mạng khi đăng xuất không được chặn việc xóa phiên local
      }
    }
    await sessionService.clearSession();
  },
};
