export type AuthToken = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number; // giây (handoff: access token sống 1 giờ = 3600)
};
