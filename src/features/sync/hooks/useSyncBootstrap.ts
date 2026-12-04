import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useConnectivityStore } from '../../../services/connectivity';
import { useAuthStore } from '../../auth/stores/authStore';
import { useSyncStore } from '../stores/syncStore';

const PROBE_INTERVAL_MS = 15000;

/**
 * Chạy một lần trong app đã đăng nhập: nạp thao tác chờ của tài khoản, và tự đồng bộ khi
 * mở app, khi app quay lại từ nền, và khi có mạng trở lại (kiểm tra định kỳ khi đang offline).
 */
export function useSyncBootstrap() {
  const accountId = useAuthStore((s) => s.currentUser?.accountId);

  useEffect(() => {
    if (!accountId) return undefined;
    const sync = async () => {
      const store = useSyncStore.getState();
      await store.load();
      if (useSyncStore.getState().ops.some((o) => o.status === 'QUEUED') && !useConnectivityStore.getState().isOffline()) await store.syncNow();
    };
    void sync();
    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void sync();
    });
    // Có mạng trở lại (từ offline sang online): đồng bộ ngay.
    const unsubscribe = useConnectivityStore.subscribe((s, prev) => {
      if (prev.online === false && s.online && !s.simulatedOffline) void sync();
      if (prev.simulatedOffline && !s.simulatedOffline && s.online) void sync();
    });
    // Đang offline thật: kiểm tra lại định kỳ.
    const timer = setInterval(() => {
      const c = useConnectivityStore.getState();
      if (!c.online && !c.simulatedOffline) void c.probe();
    }, PROBE_INTERVAL_MS);
    return () => {
      appSub.remove();
      unsubscribe();
      clearInterval(timer);
    };
  }, [accountId]);
}
