import { create } from 'zustand';
import { useAuthStore } from '../../auth/stores/authStore';
import { reminderService } from '../services/reminderService';
import type { PermissionState, ReminderStatus } from '../types';
import { toReminderErrorMessage } from '../utils/reminderErrors';

type ReminderState = {
  status: ReminderStatus | null;
  busy: boolean;
  error: string | null;
  /** Đọc trạng thái hiện tại (tùy chọn đã lưu, quyền thông báo, lời nhắc đang chờ trên thiết bị). */
  load: () => Promise<void>;
  /** Bật hoặc tắt nhắc thuốc. Bật mà chưa có quyền thông báo thì trả về 'needsPermission' (màn hình hiện popup xin quyền). */
  toggle: (enabled: boolean) => Promise<'ok' | 'needsPermission' | 'error'>;
  askPermission: () => Promise<PermissionState>;
  update: () => Promise<boolean>;
  cancelLocal: () => Promise<boolean>;
  refreshIfEnabled: () => Promise<void>;
  reset: () => void;
};

const who = () => {
  const u = useAuthStore.getState().currentUser;
  // Chỉ hồ sơ của chính mình: hồ sơ được chia sẻ do chủ hồ sơ nhắc, không đặt lời nhắc trên máy này.
  return u ? { accountId: u.accountId, profileIds: u.profiles.map((p) => p.profileId) } : null;
};

export const useReminderStore = create<ReminderState>((set, get) => {
  const run = async <T>(fn: (w: NonNullable<ReturnType<typeof who>>) => Promise<T>, fallback: T): Promise<T> => {
    const w = who();
    if (!w) return fallback;
    set({ busy: true, error: null });
    try {
      const r = await fn(w);
      set({ status: await reminderService.status(w.accountId) });
      return r;
    } catch (e) {
      set({ error: toReminderErrorMessage(e) });
      const w2 = who();
      if (w2) set({ status: await reminderService.status(w2.accountId).catch(() => get().status) });
      return fallback;
    } finally {
      set({ busy: false });
    }
  };

  return {
    status: null,
    busy: false,
    error: null,
    load: async () => {
      const w = who();
      if (!w) return;
      try {
        set({ status: await reminderService.status(w.accountId) });
      } catch (e) {
        set({ error: toReminderErrorMessage(e) });
      }
    },
    toggle: async (enabled) => {
      if (!enabled) return (await run(async (w) => reminderService.disable(w.accountId).then(() => 'ok' as const), 'error' as const));
      return run(async (w) => ((await reminderService.enable(w.accountId, w.profileIds)).needsPermission ? ('needsPermission' as const) : ('ok' as const)), 'error' as const);
    },
    askPermission: async () => {
      const p = await reminderService.requestPermission();
      const w = who();
      if (w) set({ status: await reminderService.status(w.accountId) });
      return p;
    },
    update: () => run(async (w) => (await reminderService.update(w.accountId, w.profileIds), true), false),
    cancelLocal: () => run(async () => (await reminderService.cancelLocal(), true), false),
    refreshIfEnabled: async () => {
      const w = who();
      if (!w) return;
      await reminderService.refreshIfEnabled(w.accountId, w.profileIds);
      set({ status: await reminderService.status(w.accountId).catch(() => get().status) });
    },
    reset: () => set({ status: null, busy: false, error: null }),
  };
});

// Đăng xuất hoặc đổi tài khoản: hủy lời nhắc đã đặt trên máy này (không để thông báo của tài khoản cũ còn nhắc) và xóa trạng thái.
useAuthStore.subscribe((s, prev) => {
  if (prev.currentUser && prev.currentUser.accountId !== s.currentUser?.accountId) {
    void reminderService.cancelLocal().catch(() => undefined);
    useReminderStore.getState().reset();
  }
});
