import { todayDateString } from '../../../utils/dateTime';
import type { CreateScheduleRequest, MedicationDraft, RecurrenceDto, RecurrenceType, ScheduleDto } from '../types';

export const DAY_NAMES = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const;
export const WEEKDAY_OPTIONS = [1, 2, 3, 4, 5, 6, 0].map((n) => ({ value: n, label: DAY_NAMES[n] }));
export const REPEAT_OPTIONS: { value: RecurrenceType; label: string }[] = [
  { value: 'DAILY', label: 'Hằng ngày' },
  { value: 'ONCE', label: 'Một lần' },
  { value: 'WEEKLY', label: 'Ngày trong tuần' },
];

export function repeatLabel(r: RecurrenceDto): string {
  if (r.type === 'ONCE') return 'Một lần';
  if (r.type === 'WEEKLY') {
    const days = [...(r.weekdays ?? [])].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((n) => DAY_NAMES[n]);
    return `Ngày trong tuần · ${days.join(', ')}`;
  }
  return 'Hằng ngày';
}

export const scheduleTimeLabel = (s: Pick<ScheduleDto, 'recurrence'>) => s.recurrence.local_times.join(', ');

export const emptyDraft = (): MedicationDraft => ({
  name: '',
  instruction: '',
  repeat: 'DAILY',
  weekdays: [],
  time: '20:00',
  startDate: todayDateString(),
  endDate: '',
});

export const scheduleToDraft = (s: ScheduleDto): MedicationDraft => ({
  name: s.medication_name,
  instruction: s.instructions ?? '',
  repeat: s.recurrence.type,
  weekdays: s.recurrence.weekdays ?? [],
  time: s.recurrence.local_times[0] ?? '20:00',
  startDate: s.recurrence.start_date,
  endDate: s.recurrence.end_date ?? '',
});

export const draftToRecurrence = (d: MedicationDraft): RecurrenceDto => ({
  type: d.repeat,
  local_times: [d.time.trim()],
  start_date: d.startDate.trim(),
  end_date: d.endDate.trim() ? d.endDate.trim() : null,
  ...(d.repeat === 'WEEKLY' ? { weekdays: d.weekdays } : {}),
});

export const draftToCreateRequest = (d: MedicationDraft, timezone: string): CreateScheduleRequest => ({
  medication_name: d.name.trim(),
  instructions: d.instruction.trim(),
  recurrence: draftToRecurrence(d),
  timezone,
});
