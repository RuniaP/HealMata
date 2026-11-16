/** Hồ sơ chăm sóc (chủ thể được theo dõi). Backend: Profile {profile_id, display_name, timezone}. */
export type AuthProfile = { profileId: string; displayName: string; timezone: string };

/** Người dùng hiện tại của app, dựng từ GET /session và GET /profiles. */
export type AuthUser = {
  accountId: string;
  email: string | null;
  /** Tên hiển thị: ưu tiên tên hồ sơ đang dùng, nếu chưa có thì tên tài khoản. */
  fullName: string;
  status: 'active' | 'disabled';
  emailVerified: boolean;
  /** Đã có hồ sơ và không còn gate SETUP_PROFILE. */
  firstSetupCompleted: boolean;
  profiles: AuthProfile[];
  activeProfileId: string | null;
};
