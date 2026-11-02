export type AuthStatus =
  | 'UNKNOWN'
  | 'CHECKING_SESSION'
  | 'UNAUTHENTICATED'
  | 'AUTHENTICATING'
  | 'AUTHENTICATED'
  | 'SESSION_EXPIRED';

/** Error object chuẩn của backend (DEV-HANDOFF-001, mục 12). */
export type ApiErrorResponse = {
  success: false;
  error: { code: string; message: string };
};

export type LoginRequest = { identifier: string; password: string };

export type RegisterRequest = {
  fullName: string;
  email?: string | null;
  phone?: string | null;
  password: string;
};
