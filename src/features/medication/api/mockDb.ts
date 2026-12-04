import type { DoseEventDto, DoseOccurrenceDto, ScheduleDto } from '../types';

// Cơ sở dữ liệu giả lập trong bộ nhớ cho Thuốc và Hôm nay (khớp nhau). Mất khi khởi động lại app.
export const MOCK_PROFILE_ID = 'pr_test_mai';
const TZ_OFFSET_HOURS: Record<string, number> = { 'Asia/Ho_Chi_Minh': 7, 'Asia/Singapore': 8 };
export const pad = (n: number) => String(n).padStart(2, '0');
export const dateString = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export const scheduledAtUtc = (date: string, time: string, tz: string): string => {
  const [y, mo, d] = date.split('-').map(Number);
  const [h, m] = time.split(':').map(Number);
  const ms = Date.UTC(y, mo - 1, d, h, m) - (TZ_OFFSET_HOURS[tz] ?? 7) * 3600000;
  return new Date(ms).toISOString().replace('.000Z', 'Z');
};

export const occurrenceId = (scheduleId: string, date: string, time: string) => `occ_${scheduleId}_${date}_${time.replace(':', '')}`;
export const parseOccurrenceId = (id: string) => {
  const m = /^occ_(.+)_(\d{4}-\d{2}-\d{2})_(\d{2})(\d{2})$/.exec(id);
  return m ? { scheduleId: m[1], date: m[2], time: `${m[3]}:${m[4]}` } : null;
};

const today = dateString();

export const mockState = {
  schedules: [
    {
      schedule_id: 'sch_test_0001',
      profile_id: MOCK_PROFILE_ID,
      medication_name: 'Thuốc A',
      instructions: 'Theo hướng dẫn bạn đã nhập',
      recurrence: { type: 'DAILY', local_times: ['08:00'], start_date: addDays(today, -7), end_date: null },
      timezone: 'Asia/Ho_Chi_Minh',
      status: 'ACTIVE',
      version: 1,
      effective_at: `${addDays(today, -7)}T00:00:00Z`,
    },
    {
      schedule_id: 'sch_test_0002',
      profile_id: 'pr_test_lan',
      medication_name: 'Thuốc B',
      instructions: 'Uống sau bữa trưa',
      recurrence: { type: 'DAILY', local_times: ['12:00'], start_date: addDays(today, -7), end_date: null },
      timezone: 'Asia/Ho_Chi_Minh',
      status: 'ACTIVE',
      version: 1,
      effective_at: `${addDays(today, -7)}T00:00:00Z`,
    },
    {
      // Hồ sơ người thân (Dì Hoa): hiện khi bạn được chia sẻ (Flow 05–06) để thử Hôm nay của người thân.
      schedule_id: 'sch_test_0003',
      profile_id: 'pr_hoa',
      medication_name: 'Thuốc huyết áp',
      instructions: 'Uống sau bữa sáng',
      recurrence: { type: 'DAILY', local_times: ['07:30'], start_date: addDays(today, -7), end_date: null },
      timezone: 'Asia/Ho_Chi_Minh',
      status: 'ACTIVE',
      version: 1,
      effective_at: `${addDays(today, -7)}T00:00:00Z`,
    },
  ] as (ScheduleDto & { stopped_on?: string })[],
  events: {} as Record<string, DoseEventDto[]>,
  idempotent: new Map<string, unknown>(),
  counter: 1,
};

export function occursOn(s: ScheduleDto & { stopped_on?: string }, date: string, ignoreStop = false): boolean {
  const r = s.recurrence;
  if (r.start_date > date) return false;
  if (r.end_date && r.end_date < date) return false;
  if (!ignoreStop && s.status === 'STOPPED' && s.stopped_on && date >= s.stopped_on) return false;
  if (r.type === 'ONCE') return r.start_date === date;
  if (r.type === 'WEEKLY') return (r.weekdays ?? []).includes(new Date(`${date}T12:00:00Z`).getUTCDay());
  return true;
}

/** Sự kiện đang có hiệu lực: sự kiện cuối cùng đặt trạng thái xác nhận; bỏ xác nhận nhầm thì không còn (bản gốc vẫn nằm trong dấu vết). */
export function currentDoseEvent(events: DoseEventDto[]): DoseEventDto | null {
  let current: DoseEventDto | null = null;
  for (const e of events) current = e.type === 'RETRACT_CONFIRMATION' ? null : e;
  return current;
}

/** Các lần dùng của một hồ sơ trong một ngày, kèm sự kiện ghi nhận. */
export function occurrencesFor(profileId: string, date: string): DoseOccurrenceDto[] {
  const out: DoseOccurrenceDto[] = [];
  for (const s of mockState.schedules.filter((x) => x.profile_id === profileId && occursOn(x, date, true))) {
    const stoppedOut = !occursOn(s, date);
    for (const time of s.recurrence.local_times) {
      const id = occurrenceId(s.schedule_id, date, time);
      const events = mockState.events[id] ?? [];
      // Lịch đã dừng: bỏ các lần dùng chưa ghi nhận từ ngày dừng, nhưng GIỮ lần đã có ghi nhận.
      if (stoppedOut && events.length === 0) continue;
      const current = currentDoseEvent(events);
      out.push({
        occurrence_id: id,
        profile_id: profileId,
        schedule_id: s.schedule_id,
        schedule_version: s.version,
        medication_name: s.medication_name,
        instructions: s.instructions,
        scheduled_at: scheduledAtUtc(date, time, s.timezone),
        timezone: s.timezone,
        status: current ? 'CONFIRMED' : 'NOT_REPORTED',
        version: events.length + 1,
        current_event: current,
        events,
        allowed_actions: current ? ['AMEND_TAKEN', 'RETRACT_CONFIRMATION'] : ['CONFIRM_TAKEN'],
      });
    }
  }
  return out.sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
}

export const nextId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${(mockState.counter++).toString(36)}`;
export const addDaysTo = addDays;
