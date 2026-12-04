import type { AuthProfile } from '../types';
import { accessFor } from '../utils/subjectAccess';
import { useAuthStore } from './authStore';

// Hook/selector để screen dùng gọn, chỉ re-render khi đúng phần dữ liệu thay đổi.
export const useAuthState = () => useAuthStore((s) => s.authState);
export const useCurrentUser = () => useAuthStore((s) => s.currentUser);
export const useIsAuthenticated = () => useAuthStore((s) => s.isAuthenticated);
export const useAuthLoading = () => useAuthStore((s) => s.isLoading);
export const useAuthError = () => useAuthStore((s) => s.error);

export const useProfiles = () => useAuthStore((s) => s.currentUser?.profiles ?? []);

const NO_PROFILES: AuthProfile[] = [];

/** Hồ sơ của người khác được chia sẻ cho bạn. */
export const useSharedProfiles = () => useAuthStore((s) => s.currentUser?.sharedProfiles ?? NO_PROFILES);

/** Hồ sơ chăm sóc đang dùng: hồ sơ của mình hoặc hồ sơ được chia sẻ (null nếu chưa thiết lập). */
export const useActiveProfile = () =>
  useAuthStore((s) => {
    const u = s.currentUser;
    if (!u) return null;
    return u.profiles.find((p) => p.profileId === u.activeProfileId) ?? u.sharedProfiles?.find((p) => p.profileId === u.activeProfileId) ?? null;
  });

/** Quyền của bạn trên hồ sơ đang xem. */
export const useSubjectAccess = () => {
  const profile = useActiveProfile();
  return accessFor(profile);
};
