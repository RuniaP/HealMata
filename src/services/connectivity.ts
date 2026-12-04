import { create } from 'zustand';
import { AUTH_USE_MOCK } from '../features/auth/utils/demoConfig';
import { apiClient } from './apiClient';

type ConnectivityState = {
  /** Kết nối theo kết quả gọi mạng gần nhất (mặc định coi là có mạng). */
  online: boolean;
  /** Giả lập offline để thử trong bản mock (chỉ bật được khi chạy dev). */
  simulatedOffline: boolean;
  setOnline: (online: boolean) => void;
  setSimulatedOffline: (v: boolean) => void;
  isOffline: () => boolean;
  /** Kiểm tra lại kết nối: gọi nhẹ tới server (backend thật), hoặc theo trạng thái giả lập (mock). Trả về có mạng hay không. */
  probe: () => Promise<boolean>;
};

export const useConnectivityStore = create<ConnectivityState>((set, get) => ({
  online: true,
  simulatedOffline: false,
  setOnline: (online) => {
    if (get().online !== online) set({ online });
  },
  setSimulatedOffline: (simulatedOffline) => set({ simulatedOffline }),
  isOffline: () => !get().online || get().simulatedOffline,
  probe: async () => {
    if (get().simulatedOffline) return false;
    if (AUTH_USE_MOCK) {
      set({ online: true });
      return true;
    }
    try {
      await apiClient.get<unknown>('/auth/health', { timeoutMs: 8000 });
      return true; // apiClient đã báo online qua listener
    } catch {
      return !get().isOffline();
    }
  },
}));

// Mọi lần gọi mạng tự cập nhật trạng thái kết nối.
apiClient.setConnectivityListener((online) => useConnectivityStore.getState().setOnline(online));
