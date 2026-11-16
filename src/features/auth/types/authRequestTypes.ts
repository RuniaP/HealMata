// Request body theo Backend Handoff (snake_case). Tên trường chi tiết là ĐỀ XUẤT, backend chưa khóa hợp đồng.
export type LoginRequest = { email: string; password: string };

export type RegistrationRequest = {
  email: string;
  password: string;
  display_name: string;
  accepted_terms: boolean;
};

export type EmailVerificationRequest = { email: string };
export type EmailVerificationConfirmRequest = { email: string; code: string };

export type RecoveryRequest = { email: string };
export type RecoveryConfirmRequest = { email: string; code: string; new_password: string };

export type IdentityProvider = 'google' | 'facebook';
export type ProviderExchangeRequest = { provider: IdentityProvider; provider_token: string };
export type IdentityLinkRequest = {
  provider: IdentityProvider;
  provider_token: string;
  /** Xác thực lại tài khoản cũ có cùng email trước khi liên kết. */
  email: string;
  password: string;
};

export type CreateProfileRequest = { display_name: string; timezone: string };
