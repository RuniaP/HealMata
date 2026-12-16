// Response theo Backend Handoff. Các trường của Flow 01 chưa được mô tả chi tiết trong handoff nên là GIẢ ĐỊNH, cần đối chiếu.
/** Bước tiếp theo nếu server đặt gate (email chưa xác minh, chưa có hồ sơ). */
export type NextStep = 'VERIFY_EMAIL' | 'SETUP_PROFILE' | 'EMAIL_VERIFIED';

export type AccountDto = {
  account_id: string;
  email: string | null;
  display_name: string | null;
  status: 'ACTIVE' | 'DISABLED';
  email_verified: boolean;
};

export type SessionDto = {
  /** Token phiên (null khi chỉ đọc phiên hiện tại). Cơ chế giữ phiên chưa chốt, đang giả định Bearer token. */
  token: string | null;
  expires_at: string | null;
  /** Backend thật cấp refresh token (xoay vòng mỗi lần làm mới). Mock không có. */
  refresh_token?: string | null;
  /** Thời hạn access token, tính bằng giây (backend thật: 900). */
  expires_in?: number | null;
};

/** Trả về bởi login, registrations, email-verifications/confirm, provider/exchange, identities/link và GET /session. */
export type SessionResponse = {
  account: AccountDto;
  session: SessionDto | null;
  next_step: NextStep | null;
};

export type ProfileDto = { profile_id: string; display_name: string; timezone: string };
export type ProfileListResponse = { items: ProfileDto[] };

/** Trả về bởi email-verifications và recoveries (thông báo chung, không lộ email có tồn tại hay không). */
export type AcceptedResponse = { accepted: boolean; resend_after?: number };
