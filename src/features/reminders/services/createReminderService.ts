import type { ScheduleDto } from '../../medication/types';
import { ReminderError, type PermissionState, type ReminderPlanResult, type ReminderStatus } from '../types';
import { PLAN_STALE_AFTER_MS, REMINDER_CONTENT, REMINDER_HORIZON_DAYS, planReminders } from '../utils/reminderPlan';
import type { NotificationPort } from './notificationPort';
import type { ReminderPreferenceStore } from './reminderPreferenceService';

export type ReminderDeps = {
  port: NotificationPort;
  prefs: ReminderPreferenceStore;
  /** Các lịch thuốc của một hồ sơ (chỉ cần lịch đang hiệu lực). */
  listSchedules: (profileId: string) => Promise<ScheduleDto[]>;
  now?: () => Date;
};

/** Dịch vụ nhắc thuốc: bật/tắt, xin quyền, lập và đặt lời nhắc. Dùng cổng thông báo để thay được khi kiểm thử. */
export function createReminderService(deps: ReminderDeps) {
  const { port, prefs } = deps;
  const now = () => (deps.now ? deps.now() : new Date());
  // Một lần cập nhật chạy tại một thời điểm; yêu cầu đến trong lúc đó dùng chung kết quả.
  let inflight: Promise<ReminderPlanResult> | null = null;

  const isStale = (enabled: boolean, plan: ReminderPlanResult | null, scheduledCount: number) => {
    if (!enabled) return false;
    if (!plan) return true;
    if (plan.count > 0 && scheduledCount === 0) return true; // hệ điều hành đã xóa lời nhắc (ví dụ khởi động lại, cài lại)
    return now().getTime() - new Date(plan.plannedAt).getTime() > PLAN_STALE_AFTER_MS;
  };

  async function status(accountId: string): Promise<ReminderStatus> {
    const [pref, permission, scheduledCount] = await Promise.all([prefs.load(accountId), port.getPermission(), port.countScheduled().catch(() => 0)]);
    return { enabled: pref.enabled, permission, deviceName: port.deviceName(), plan: pref.plan, scheduledCount, stale: isStale(pref.enabled, pref.plan, scheduledCount) };
  }

  async function requestPermission(): Promise<PermissionState> {
    return port.requestPermission();
  }

  async function update(accountId: string, profileIds: string[]): Promise<ReminderPlanResult> {
    if (inflight) return inflight;
    inflight = (async () => {
      const pref = await prefs.load(accountId);
      if (!pref.enabled) throw new ReminderError('NOT_ENABLED');
      if ((await port.getPermission()) !== 'granted') throw new ReminderError('NO_PERMISSION');
      // Lấy hết lịch trước; một hồ sơ lỗi thì giữ nguyên lời nhắc đang có (không xóa nhầm).
      let all: ScheduleDto[];
      try {
        all = (await Promise.all(profileIds.map((id) => deps.listSchedules(id)))).flat();
      } catch {
        throw new ReminderError('LOAD_FAILED');
      }
      const at = now();
      const planned = planReminders(all, at);
      let count: number;
      try {
        count = await port.replaceAll(planned, REMINDER_CONTENT);
      } catch {
        throw new ReminderError('SCHEDULE_FAILED');
      }
      const plan: ReminderPlanResult = {
        count,
        schedules: all.filter((s) => s.status === 'ACTIVE').length,
        plannedAt: at.toISOString(),
        horizonDays: REMINDER_HORIZON_DAYS,
        next: planned.slice(0, 3).map((p) => ({ occurrenceId: p.occurrenceId, date: p.date, time: p.time })),
      };
      await prefs.save(accountId, { enabled: true, plan });
      return plan;
    })().finally(() => {
      inflight = null;
    });
    return inflight;
  }

  /** Bật: lưu lựa chọn. Có quyền thông báo thì đặt luôn lời nhắc; chưa có quyền thì trả về cần xin quyền. */
  async function enable(accountId: string, profileIds: string[]): Promise<{ needsPermission: boolean; plan: ReminderPlanResult | null }> {
    const pref = await prefs.load(accountId);
    await prefs.save(accountId, { enabled: true, plan: pref.plan });
    if ((await port.getPermission()) !== 'granted') return { needsPermission: true, plan: null };
    return { needsPermission: false, plan: await update(accountId, profileIds) };
  }

  /** Tắt: hủy mọi lời nhắc đã đặt trên thiết bị này. Xem và ghi nhận thuốc vẫn dùng bình thường. */
  async function disable(accountId: string): Promise<void> {
    await prefs.save(accountId, { enabled: false, plan: null });
    await port.cancelAll();
  }

  /** Cập nhật nếu đang bật và có quyền; không bao giờ ném lỗi (dùng sau khi sửa lịch và khi mở app). */
  async function refreshIfEnabled(accountId: string, profileIds: string[]): Promise<ReminderPlanResult | null> {
    try {
      const pref = await prefs.load(accountId);
      if (!pref.enabled || (await port.getPermission()) !== 'granted') return null;
      return await update(accountId, profileIds);
    } catch {
      return null;
    }
  }

  /** Hủy lời nhắc trên thiết bị này mà không đổi lựa chọn (đăng xuất, đổi tài khoản, "Hủy lời nhắc trên thiết bị này"). */
  const cancelLocal = () => port.cancelAll();

  return { status, requestPermission, update, enable, disable, refreshIfEnabled, cancelLocal, onOpen: port.onOpen };
}

export type ReminderService = ReturnType<typeof createReminderService>;
