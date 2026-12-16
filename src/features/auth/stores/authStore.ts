import { create } from 'zustand';
import { GROUP_BACKEND } from '../utils/demoConfig';
import { setActorId, setActorName } from '../../../utils/actorContext';
import { authService, profilePreferenceService, sessionService, type AuthFlowResult } from '../services';
import type {
  AuthOutcome,
  AuthProfile,
  AuthStatus,
  AuthUser,
  CreateProfileRequest,
  EmailVerificationConfirmRequest,
  IdentityLinkRequest,
  LoginRequest,
  RegistrationRequest,
} from '../types';
import { toAuthErrorMessage, type AuthErrorContext } from '../utils/authErrorMapper';
import { profileFromDto } from '../utils/sessionMapper';

// ASR-005/006: store KHÔNG lưu password hay mã xác minh. Chỉ nhận chúng làm tham số rồi chuyển cho service.
type AuthData = {
  authState: AuthStatus;
  currentUser: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
};

type AuthActions = {
  checkSession: () => Promise<void>;
  /** Thành công: AUTHENTICATED. Server yêu cầu xác minh email: VERIFY_EMAIL. Lỗi: FAILED (state về UNAUTHENTICATED, `error` được set). */
  login: (body: LoginRequest) => Promise<AuthOutcome>;
  register: (body: RegistrationRequest) => Promise<AuthOutcome>;
  confirmEmail: (body: EmailVerificationConfirmRequest) => Promise<AuthOutcome>;
  linkIdentity: (body: IdentityLinkRequest) => Promise<AuthOutcome>;
  /** Tạo hồ sơ (lần đầu hoặc hồ sơ thêm). `activate`: chuyển sang hồ sơ vừa tạo. Trả về message lỗi hoặc null nếu thành công. */
  createProfile: (body: CreateProfileRequest, options?: { activate?: boolean }) => Promise<string | null>;
  /** Đổi hồ sơ đang xem (Flow 03). Dữ liệu của từng hồ sơ được tải riêng theo profileId. */
  setActiveProfile: (profileId: string) => void;
  /** Cập nhật danh sách hồ sơ được chia sẻ (từ grant chiều đến). Hồ sơ đang xem mà không còn grant thì giữ lại với quyền đã mất (hiện "Quyền truy cập đã thay đổi"). */
  setSharedProfiles: (list: AuthProfile[]) => void;
  logout: () => Promise<void>;
  setSessionExpired: () => Promise<void>;
  /** SESSION_EXPIRED → UNAUTHENTICATED khi user bấm "Đăng nhập lại". */
  acknowledgeSessionExpired: () => void;
  setCurrentUser: (user: AuthUser | null) => void;
  clearAuthState: () => void;
  clearError: () => void;
};

export type AuthStore = AuthData & AuthActions;

const signedOut = (authState: AuthStatus): Partial<AuthData> => ({
  authState,
  currentUser: null,
  isAuthenticated: false,
  isLoading: false,
});

// ASR-004: checkSession đang chạy thì các lần gọi sau dùng lại cùng một promise (không gọi /session lặp).
let checkSessionPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthStore>((set, get) => {
  /** Mọi thay đổi authState đi qua đây để isAuthenticated luôn khớp authState (ASR-001). */
  const commit = (patch: Partial<AuthData>) =>
    set((s) => {
      const authState = patch.authState ?? s.authState;
      return { ...patch, isAuthenticated: authState === 'AUTHENTICATED' };
    });

  const authenticate = async (run: () => Promise<AuthFlowResult>, context: AuthErrorContext): Promise<AuthOutcome> => {
    if (get().authState === 'AUTHENTICATING') return 'FAILED'; // chặn bấm lặp
    commit({ authState: 'AUTHENTICATING', isLoading: true, error: null });
    try {
      const result = await run();
      if (result.status === 'VERIFY_EMAIL' || result.status === 'EMAIL_VERIFIED') {
        commit({ ...signedOut('UNAUTHENTICATED'), error: null });
        return result.status;
      }
      commit({ authState: 'AUTHENTICATED', currentUser: result.user, isLoading: false, error: null });
      return 'AUTHENTICATED';
    } catch (e) {
      commit({ ...signedOut('UNAUTHENTICATED'), error: toAuthErrorMessage(e, context) });
      return 'FAILED';
    }
  };

  return {
    authState: 'UNKNOWN',
    currentUser: null,
    isAuthenticated: false,
    isLoading: false,
    error: null,

    checkSession: () => {
      if (checkSessionPromise) return checkSessionPromise;
      checkSessionPromise = (async () => {
        commit({ authState: 'CHECKING_SESSION', isLoading: true, error: null });
        try {
          const user = await sessionService.restoreSession();
          if (user) commit({ authState: 'AUTHENTICATED', currentUser: user, isLoading: false });
          else commit(signedOut('UNAUTHENTICATED'));
        } catch {
          commit(signedOut('UNAUTHENTICATED'));
        } finally {
          checkSessionPromise = null;
        }
      })();
      return checkSessionPromise;
    },

    login: (body) => authenticate(() => authService.login(body), 'login'),
    register: (body) => authenticate(() => authService.register(body), 'register'),
    confirmEmail: (body) => authenticate(() => authService.confirmEmail(body), 'verifyEmail'),
    linkIdentity: (body) => authenticate(() => authService.linkIdentity(body), 'link'),

    createProfile: async (body, options) => {
      const user = get().currentUser;
      if (!user) return toAuthErrorMessage(null);
      try {
        const dto = await authService.createProfile(body);
        const profile: AuthProfile = profileFromDto(dto);
        const isFirst = user.profiles.length === 0;
        const activate = isFirst || options?.activate === true;
        set({
          currentUser: {
            ...user,
            fullName: isFirst && !user.fullName ? profile.displayName : user.fullName,
            firstSetupCompleted: true,
            profiles: [...user.profiles, profile],
            activeProfileId: activate ? profile.profileId : user.activeProfileId,
          },
        });
        if (activate) void profilePreferenceService.setActiveProfileId(user.accountId, profile.profileId);
        return null;
      } catch (e) {
        return toAuthErrorMessage(e);
      }
    },

    setActiveProfile: (profileId) => {
      const user = get().currentUser;
      if (!user || user.activeProfileId === profileId) return;
      const own = user.profiles.some((p) => p.profileId === profileId);
      if (!own && !(user.sharedProfiles ?? []).some((p) => p.profileId === profileId)) return;
      set({ currentUser: { ...user, activeProfileId: profileId } });
      // Chỉ nhớ hồ sơ của chính mình: hồ sơ được chia sẻ có thể bị thu hồi, không tự mở lại khi khởi động.
      if (own) void profilePreferenceService.setActiveProfileId(user.accountId, profileId);
    },

    setSharedProfiles: (list) => {
      // Mock grants cannot authorize access to a real Go profile.
      if (GROUP_BACKEND) return;
      const user = get().currentUser;
      if (!user) return;
      const active = user.activeProfileId;
      const previous = (user.sharedProfiles ?? []).find((p) => p.profileId === active);
      const next = [...list];
      if (previous?.access && !list.some((p) => p.profileId === active)) {
        const none = { schedule: false, medicine: false, health: false, write: false, edit: false };
        next.push({ ...previous, access: { ...previous.access, scopes: none, active: false } });
      }
      set({ currentUser: { ...user, sharedProfiles: next } });
    },

    logout: async () => {
      try {
        await authService.logout();
      } finally {
        // ASR-002: xóa user, token và lỗi
        commit({ ...signedOut('UNAUTHENTICATED'), error: null });
      }
    },

    setSessionExpired: async () => {
      if (get().authState !== 'AUTHENTICATED') return; // chỉ AUTHENTICATED → SESSION_EXPIRED
      commit({ ...signedOut('SESSION_EXPIRED'), error: null }); // đổi state ngay để UI hiện popup
      await sessionService.clearSession();
    },

    acknowledgeSessionExpired: () => {
      if (get().authState === 'SESSION_EXPIRED') commit({ authState: 'UNAUTHENTICATED', error: null });
    },

    setCurrentUser: (currentUser) => set({ currentUser }),
    clearAuthState: () => commit({ ...signedOut('UNAUTHENTICATED'), error: null }),
    clearError: () => set({ error: null }),
  };
});

// Tên người thao tác cho API giả lập (backend thật tự lấy người thao tác từ token).
useAuthStore.subscribe((s) => {
  setActorName(s.currentUser?.fullName);
  setActorId(s.currentUser?.accountId);
});
