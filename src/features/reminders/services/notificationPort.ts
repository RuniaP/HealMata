import type { PermissionState, PlannedReminder, ReminderPayload } from '../types';

/**
 * Cổng tới thông báo của thiết bị. Lời nhắc là thông báo cục bộ đặt trên chính thiết bị này (không phụ thuộc backend).
 * Tách thành cổng để logic lập kế hoạch kiểm thử được mà không cần máy thật.
 */
export interface NotificationPort {
  deviceName(): string;
  getPermission(): Promise<PermissionState>;
  /** Hiện hộp thoại xin quyền của hệ điều hành (chỉ hiện được nếu chưa bị từ chối hẳn). */
  requestPermission(): Promise<PermissionState>;
  /** Thay toàn bộ lời nhắc HealMata đã đặt bằng danh sách mới. Trả về số lời nhắc đã đặt. */
  replaceAll(items: PlannedReminder[], content: { title: string; body: string }): Promise<number>;
  cancelAll(): Promise<void>;
  /** Số thông báo HealMata thực sự đang chờ trên thiết bị. */
  countScheduled(): Promise<number>;
  /** Gọi handler khi người dùng mở một thông báo (kể cả thông báo đã mở app từ trạng thái tắt). Trả về hàm hủy đăng ký. */
  onOpen(handler: (payload: ReminderPayload) => void): () => void;
}

/** Cổng trong bộ nhớ, dùng cho kiểm thử. */
export function createMemoryPort(initial: { permission?: PermissionState; canAsk?: boolean; failSchedule?: boolean } = {}) {
  let permission: PermissionState = initial.permission ?? 'undetermined';
  let canAsk = initial.canAsk ?? true;
  let items: PlannedReminder[] = [];
  const handlers = new Set<(p: ReminderPayload) => void>();
  let failSchedule = initial.failSchedule ?? false;
  const port: NotificationPort & {
    scheduled: () => PlannedReminder[];
    setPermission: (p: PermissionState, canAskAgain?: boolean) => void;
    setFail: (v: boolean) => void;
    open: (p: ReminderPayload) => void;
    lastContent: { title: string; body: string } | null;
  } = {
    lastContent: null,
    deviceName: () => 'Thiết bị này',
    getPermission: async () => permission,
    requestPermission: async () => {
      if (permission === 'undetermined' && canAsk) permission = 'granted';
      else if (permission !== 'granted') permission = 'denied';
      return permission;
    },
    replaceAll: async (next, content) => {
      if (failSchedule) throw new Error('schedule failed');
      items = [...next];
      port.lastContent = content;
      return items.length;
    },
    cancelAll: async () => {
      items = [];
    },
    countScheduled: async () => items.length,
    onOpen: (h) => {
      handlers.add(h);
      return () => handlers.delete(h);
    },
    scheduled: () => items,
    setPermission: (p, canAskAgain = true) => {
      permission = p;
      canAsk = canAskAgain;
    },
    setFail: (v) => {
      failSchedule = v;
    },
    open: (p) => handlers.forEach((h) => h(p)),
  };
  return port;
}
