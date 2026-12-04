import { addDays, dateInZone, zonedDateTimeToIso } from '../../../utils/dateTime';
import { occurrenceId } from '../../medication/api/mockDb';
import type { RecurrenceDto, ScheduleDto } from '../../medication/types';
import type { PlannedReminder } from '../types';

/** Chỉ đặt lời nhắc cho vài ngày tới: iOS giữ tối đa 64 thông báo cục bộ, và lịch có thể đổi nên kế hoạch được làm mới thường xuyên. */
export const REMINDER_HORIZON_DAYS = 3;
export const MAX_PENDING_REMINDERS = 60;
export const REMINDER_ID_PREFIX = 'hm-rem-';
/** Kế hoạch cũ hơn mức này thì coi là "Cần cập nhật" (khung thời gian đặt đã trôi qua). */
export const PLAN_STALE_AFTER_MS = 24 * 60 * 60 * 1000;

/** Nội dung thông báo riêng tư tối thiểu: không tên thuốc, liều, hay thông tin sức khỏe trên màn hình khóa. */
export const REMINDER_CONTENT = { title: 'HealMata', body: 'Đến giờ dùng thuốc theo lịch của bạn.' } as const;

const weekdayOf = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay(); // 0 = Chủ nhật ... 6 = Thứ bảy

/** Lần dùng có rơi vào ngày này không (ngày theo múi giờ của lịch). Giống quy tắc của lịch thuốc: DAILY, WEEKLY (các thứ), ONCE (đúng ngày bắt đầu). */
export function occursOnDate(r: RecurrenceDto, date: string): boolean {
  if (date < r.start_date) return false;
  if (r.end_date && date > r.end_date) return false;
  if (r.type === 'ONCE') return date === r.start_date;
  if (r.type === 'WEEKLY') return (r.weekdays ?? []).includes(weekdayOf(date));
  return true;
}

/**
 * Lập kế hoạch lời nhắc từ các lịch thuốc: mọi lần dùng trong REMINDER_HORIZON_DAYS ngày tới còn ở tương lai,
 * chỉ từ lịch đang hiệu lực (ACTIVE). Lịch đã dừng không có lời nhắc. Sắp theo thời gian, giới hạn MAX_PENDING_REMINDERS.
 */
export function planReminders(schedules: ScheduleDto[], now: Date, horizonDays = REMINDER_HORIZON_DAYS, limit = MAX_PENDING_REMINDERS): PlannedReminder[] {
  const out: PlannedReminder[] = [];
  for (const s of schedules) {
    if (s.status !== 'ACTIVE') continue;
    const tz = s.timezone;
    const today = dateInZone(now.toISOString(), tz);
    for (let i = 0; i < horizonDays; i += 1) {
      const date = addDays(today, i);
      if (!occursOnDate(s.recurrence, date)) continue;
      for (const time of s.recurrence.local_times) {
        const fireAt = zonedDateTimeToIso(date, time, tz);
        if (new Date(fireAt).getTime() <= now.getTime()) continue;
        const occ = occurrenceId(s.schedule_id, date, time);
        out.push({ id: `${REMINDER_ID_PREFIX}${occ}`, fireAt, profileId: s.profile_id, scheduleId: s.schedule_id, occurrenceId: occ, date, time });
      }
    }
  }
  out.sort((a, b) => new Date(a.fireAt).getTime() - new Date(b.fireAt).getTime() || a.id.localeCompare(b.id));
  return out.slice(0, limit);
}
