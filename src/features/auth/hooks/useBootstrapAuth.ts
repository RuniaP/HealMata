import { useEffect } from 'react';
import { useAuthStore } from '../stores';

/** Splash (HM-STA-01): kiểm tra phiên khi mở app. */
export function useBootstrapAuth() {
  const setStatus = useAuthStore((s) => s.setStatus);

  useEffect(() => {
    setStatus('CHECKING_SESSION');
    // TODO: đọc token từ SecureStore + gọi GET /auth/me, sau đó AUTHENTICATED hoặc UNAUTHENTICATED
    const t = setTimeout(() => setStatus('UNAUTHENTICATED'), 1000);
    return () => clearTimeout(t);
  }, [setStatus]);
}
