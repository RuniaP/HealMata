/** Phiên đăng nhập lưu trong Secure Storage. refreshToken chỉ có khi backend cấp (handoff chưa chốt cơ chế phiên). */
export type AuthToken = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};
