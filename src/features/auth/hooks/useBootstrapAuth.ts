import { useEffect } from 'react';
import { useAuthStore } from '../stores';

export function useBootstrapAuth() {
  const setStatus = useAuthStore((s) => s.setStatus);

  useEffect(() => {
    setStatus('CHECKING_SESSION');
    const t = setTimeout(() => setStatus('UNAUTHENTICATED'), 1000); // TODO: restore session
    return () => clearTimeout(t);
  }, [setStatus]);
}