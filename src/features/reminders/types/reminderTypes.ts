export type PermissionState = 'granted' | 'denied' | 'undetermined';

/** Một lời nhắc cụ thể sẽ được đặt trên thiết bị (thông báo cục bộ). */
export type PlannedReminder = {
  /** Định danh ổn định: cùng lần dùng thì cùng id. */
  id: string;
  /** Thời điểm nhắc, ISO có offset theo múi giờ của lịch. */
  fireAt: string;
  profileId: string;
  scheduleId: string;
  occurrenceId: string;
  date: string;
  time: string;
};

/** Dữ liệu đi kèm thông báo để mở đúng lần dùng. Không chứa tên thuốc hay thông tin sức khỏe. */
export type ReminderPayload = { profileId: string; scheduleId: string; occurrenceId: string };

export type ReminderPlanResult = {
  /** Số lời nhắc đã đặt trên thiết bị này. */
  count: number;
  /** Số lịch thuốc đang hiệu lực được dùng để lập kế hoạch. */
  schedules: number;
  plannedAt: string;
  horizonDays: number;
  /** Các lời nhắc sắp tới (tối đa 3), chỉ có thời điểm và lần dùng. */
  next: { occurrenceId: string; date: string; time: string }[];
};

export type ReminderStatus = {
  enabled: boolean;
  permission: PermissionState;
  deviceName: string;
  plan: ReminderPlanResult | null;
  /** Số thông báo HealMata thực sự đang chờ trên thiết bị (hệ điều hành báo). */
  scheduledCount: number;
  /** Cần cập nhật: đã bật nhưng chưa đặt, hoặc kế hoạch đã cũ. */
  stale: boolean;
};

export type ReminderErrorCode = 'NOT_ENABLED' | 'NO_PERMISSION' | 'SCHEDULE_FAILED' | 'LOAD_FAILED';
export class ReminderError extends Error {
  code: ReminderErrorCode;
  constructor(code: ReminderErrorCode) {
    super(code);
    this.code = code;
  }
}
