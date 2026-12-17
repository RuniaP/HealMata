/** Phiên đăng nhập lưu trong Secure Storage. */
export type AuthToken = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};
