import { useAuthStore } from './authStore';

// Hook/selector để screen dùng gọn, chỉ re-render khi đúng phần dữ liệu thay đổi.
export const useAuthState = () => useAuthStore((s) => s.authState);
export const useCurrentUser = () => useAuthStore((s) => s.currentUser);
export const useIsAuthenticated = () => useAuthStore((s) => s.isAuthenticated);
export const useAuthLoading = () => useAuthStore((s) => s.isLoading);
export const useAuthError = () => useAuthStore((s) => s.error);

export const useProfiles = () => useAuthStore((s) => s.currentUser?.profiles ?? []);

/** Hồ sơ chăm sóc đang dùng (null nếu chưa thiết lập). */
export const useActiveProfile = () =>
  useAuthStore((s) => s.currentUser?.profiles.find((p) => p.profileId === s.currentUser?.activeProfileId) ?? null);
