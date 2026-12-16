import type { RecurrenceDto, RecurrenceType, ScheduleDto } from '../types';
import { GROUP_BACKEND } from '../../auth/utils/demoConfig';
import { ApiError } from '../../../services/apiClient';

// Dịch giữa hợp đồng backend (API_HANDOFF_FRONTEND, Flow 02) và mô hình nội bộ của app.
// Nội bộ:  type DAILY | WEEKLY | ONCE, weekdays 0 = Chủ nhật ... 6 = Thứ bảy.
// Backend: type DAILY | WEEKDAYS | ONE_TIME, days_of_week 1 = Thứ 2 ... 7 = Chủ nhật.
export type BackendRecurrenceType = 'DAILY' | 'WEEKDAYS' | 'ONE_TIME';

export type BackendRecurrence = {
  type: BackendRecurrenceType;
  local_times: string[];
  start_date: string;
  end_date?: string | null;
  days_of_week?: number[];
};

export type BackendSchedule = {
  schedule_id: string;
  profile_id: string;
  status: 'ACTIVE' | 'STOPPED';
  version: number;
  medication_name: string;
  instructions?: string | null;
  recurrence: BackendRecurrence;
  timezone: string;
  effective_at?: string | null;
};

export type BackendPagination = { page: number; limit: number; total_items: number; total_pages: number; has_more: boolean };
export type BackendScheduleList = { items: BackendSchedule[]; pagination: BackendPagination };

const TYPE_TO_BACKEND: Record<RecurrenceType, BackendRecurrenceType> = { DAILY: 'DAILY', WEEKLY: 'WEEKDAYS', ONCE: 'ONE_TIME' };
const TYPE_FROM_BACKEND: Record<BackendRecurrenceType, RecurrenceType> = { DAILY: 'DAILY', WEEKDAYS: 'WEEKLY', ONE_TIME: 'ONCE' };

export const weekdayToBackend = (d: number) => (d === 0 ? 7 : d);
export const weekdayFromBackend = (d: number) => (d === 7 ? 0 : d);

export function recurrenceToBackend(r: RecurrenceDto): BackendRecurrence {
  const out: BackendRecurrence = { type: TYPE_TO_BACKEND[r.type], local_times: r.local_times, start_date: r.start_date };
  if (r.end_date) out.end_date = r.end_date;
  if (r.type === 'WEEKLY') {
    out.days_of_week = [...(r.weekdays ?? [])].map(weekdayToBackend).sort((a, b) => a - b);
    if (GROUP_BACKEND && out.days_of_week.join(',') !== '1,2,3,4,5') throw new ApiError('VALIDATION_FAILED', 400, { serverMessage: 'Backend nhóm chỉ hỗ trợ lặp thứ Hai đến thứ Sáu.' });
  }
  return out;
}

export function recurrenceFromBackend(b: BackendRecurrence): RecurrenceDto {
  const type = TYPE_FROM_BACKEND[b.type] ?? 'DAILY';
  const out: RecurrenceDto = { type, local_times: b.local_times ?? [], start_date: b.start_date, end_date: b.end_date ?? null };
  if (type === 'WEEKLY') out.weekdays = GROUP_BACKEND ? [1, 2, 3, 4, 5] : (b.days_of_week ?? []).map(weekdayFromBackend);
  return out;
}

export const scheduleFromBackend = (b: BackendSchedule): ScheduleDto => ({
  schedule_id: b.schedule_id,
  profile_id: b.profile_id,
  medication_name: b.medication_name,
  instructions: b.instructions ?? null,
  recurrence: recurrenceFromBackend(b.recurrence),
  timezone: b.timezone,
  status: b.status,
  version: b.version,
  effective_at: b.effective_at ?? null,
});
