import { useEffect, useState } from 'react';
import { apiClient } from '../../../services/apiClient';
import { useAuthStore } from '../stores';

/** Thời gian tối thiểu hiển thị Splash để người dùng kịp thấy logo (Figma). */
export const SPLASH_MIN_MS = 1200;

/** Splash: kiểm tra phiên khi mở app (UNKNOWN → CHECKING_SESSION → AUTHENTICATED/UNAUTHENTICATED). */
export function useBootstrapAuth(): boolean {
  const [splashDone, setSplashDone] = useState(false);
  const checkSession = useAuthStore((s) => s.checkSession);
  const setSessionExpired = useAuthStore((s) => s.setSessionExpired);

  useEffect(() => {
    apiClient.setUnauthorizedHandler(() => void setSessionExpired());
    return () => apiClient.setUnauthorizedHandler(null);
  }, [setSessionExpired]);

  useEffect(() => {
    void checkSession(); // checkSession tự chặn gọi lặp
    const timer = setTimeout(() => setSplashDone(true), SPLASH_MIN_MS);
    return () => clearTimeout(timer);
  }, [checkSession]);

  return splashDone;
}
