import type { AuthProfile, AuthUser, ProfileDto, SessionResponse } from '../types';

export const profileFromDto = (p: ProfileDto): AuthProfile => ({
  profileId: p.profile_id,
  displayName: p.display_name,
  timezone: p.timezone,
});

/** Dựng user của app từ GET /session và GET /profiles (hoặc response đăng nhập). */
export function buildUser(session: SessionResponse, profiles: ProfileDto[], preferredProfileId?: string | null): AuthUser {
  const list = profiles.map(profileFromDto);
  // Hồ sơ đầu tiên là hồ sơ của chính tài khoản; hồ sơ đang dùng là lựa chọn đã nhớ nếu còn hợp lệ.
  const active = list.find((p) => p.profileId === preferredProfileId) ?? list[0] ?? null;
  return {
    accountId: session.account.account_id,
    email: session.account.email,
    fullName: session.account.display_name ?? list[0]?.displayName ?? '',
    status: session.account.status === 'DISABLED' ? 'disabled' : 'active',
    emailVerified: session.account.email_verified,
    firstSetupCompleted: list.length > 0 && session.next_step !== 'SETUP_PROFILE',
    profiles: list,
    activeProfileId: active?.profileId ?? null,
  };
}
