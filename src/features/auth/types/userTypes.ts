/** Phạm vi một grant (Flow 05–07). */
export type SharedScopes = { schedule: boolean; medicine: boolean; health: boolean; write: boolean; edit: boolean };

/** Quyền của người dùng trên hồ sơ của NGƯỜI KHÁC (grant chiều đến). */
export type SharedAccess = { grantId: string; ownerName: string; scopes: SharedScopes; active: boolean };

/** Hồ sơ chăm sóc (chủ thể được theo dõi). */
export type AuthProfile = { profileId: string; displayName: string; timezone: string; access?: SharedAccess };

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
  /** Hồ sơ của người khác được chia sẻ cho bạn (lấy từ grant chiều đến). */
  sharedProfiles?: AuthProfile[];
  activeProfileId: string | null;
};
