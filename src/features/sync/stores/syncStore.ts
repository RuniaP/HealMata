import { create } from 'zustand';
import { useAuthStore } from '../../auth/stores/authStore';
import { syncService } from '../services/syncService';
import type { QueuedOp, SyncReport } from '../types';

type SyncState = {
  /** Thao tác chờ của tài khoản đang đăng nhập (tài khoản khác không hiện ở đây). */
  ops: QueuedOp[];
  syncing: boolean;
  report: SyncReport | null;
  load: () => Promise<void>;
  syncNow: () => Promise<SyncReport | null>;
  remove: (id: string) => Promise<void>;
  /** Bỏ mọi thao tác chưa gửi của tài khoản này (đăng xuất và bỏ phần chưa gửi). */
  discardAll: () => Promise<void>;
  reset: () => void;
};

const accountId = () => useAuthStore.getState().currentUser?.accountId ?? null;

export const useSyncStore = create<SyncState>((set, get) => ({
  ops: [],
  syncing: false,
  report: null,
  load: async () => {
    const id = accountId();
    set({ ops: id ? await syncService.list(id).catch(() => []) : [] });
  },
  syncNow: async () => {
    const id = accountId();
    if (!id) return null;
    set({ syncing: true });
    try {
      const report = await syncService.syncNow(id);
      set({ report });
      return report;
    } finally {
      await get().load();
      set({ syncing: false });
    }
  },
  remove: async (opId) => {
    const id = accountId();
    if (!id) return;
    await syncService.remove(id, opId);
    await get().load();
  },
  discardAll: async () => {
    const id = accountId();
    if (!id) return;
    await syncService.removeAll(id);
    await get().load();
  },
  reset: () => set({ ops: [], syncing: false, report: null }),
}));

// Đổi hoặc thoát tài khoản: không để thao tác của tài khoản trước hiện ở tài khoản sau (dữ liệu vẫn nằm trong kho của tài khoản cũ).
useAuthStore.subscribe((s, prev) => {
  if (prev.currentUser?.accountId !== s.currentUser?.accountId) {
    useSyncStore.getState().reset();
    if (s.currentUser) void useSyncStore.getState().load();
  }
});
