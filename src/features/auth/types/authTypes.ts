export type AuthStatus =
  | 'UNKNOWN'
  | 'CHECKING_SESSION'
  | 'UNAUTHENTICATED'
  | 'AUTHENTICATING'
  | 'AUTHENTICATED'
  | 'SESSION_EXPIRED';

/** Kết quả một luồng xác thực: vào app, hoặc phải xác minh email trước. */
export type AuthOutcome = 'AUTHENTICATED' | 'VERIFY_EMAIL' | 'EMAIL_VERIFIED' | 'FAILED';
