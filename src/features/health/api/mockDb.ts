import { zonedDateTimeToIso } from '../../../utils/dateTime';
import type { HealthRecordDto } from '../types';

// Cơ sở dữ liệu giả lập trong bộ nhớ cho Sức khỏe (mất khi khởi động lại app).
const MOCK_TZ = 'Asia/Ho_Chi_Minh';
const MOCK_PROFILE_ID = 'pr_test_mai';
const pad = (n: number) => String(n).padStart(2, '0');
const dateString = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

let counter = 1;
export const nextRecordId = () => `hr_${Date.now().toString(36)}${(counter++).toString(36)}`;

const measurement = (date: string, time: string, metric: HealthRecordDto['metric'], value: string, unit: string, source: HealthRecordDto['source'] = 'SELF_ENTRY', profileId = MOCK_PROFILE_ID, actor = 'Ngọc Mai'): HealthRecordDto => ({
  record_id: nextRecordId(),
  profile_id: profileId,
  kind: 'MEASUREMENT',
  metric,
  value,
  unit,
  measured_at: zonedDateTimeToIso(date, time, MOCK_TZ),
  source,
  actor_name: actor,
  version: 1,
  revisions: [],
  answers: null,
  questionnaire_version: null,
});

function seed(): HealthRecordDto[] {
  const today = dateString();
  const bp = [[-6, '121 / 79'], [-5, '119 / 77'], [-4, '124 / 82'], [-2, '117 / 75'], [-1, '120 / 78'], [0, '118 / 76']] as const; // thiếu ngày -3
  const items = bp.map(([off, v]) => measurement(addDays(today, off), '09:30', 'BLOOD_PRESSURE', v, 'mmHg'));
  items.push(measurement(addDays(today, -1), '09:35', 'HEART_RATE', '72', 'bpm', 'EXTERNAL_DEVICE'));
  items.push(measurement(addDays(today, -2), '07:10', 'WEIGHT', '54.5', 'kg'));
  items.push({
    ...measurement(addDays(today, -1), '20:45', 'CHECKIN', '', ''),
    kind: 'CHECKIN',
    source: 'SELF_REPORT',
    answers: { feeling: 4, sleepHours: 7, sleepQuality: 4, activityMinutes: 30, stress: 2, symptom: 'none' },
    questionnaire_version: 'demo-1',
  });
  // Hồ sơ người thân (Dì Hoa) để thử Hôm nay của người thân và nhập số đo hộ.
  for (const [off, v] of [[-2, '132 / 84'], [-1, '129 / 82'], [0, '127 / 80']] as const) {
    items.push(measurement(addDays(today, off), '08:00', 'BLOOD_PRESSURE', v, 'mmHg', 'SELF_ENTRY', 'pr_hoa', 'Dì Hoa'));
  }
  return items;
}

export const healthMock = {
  records: seed(),
  idempotent: new Map<string, unknown>(),
};

export const healthRecordCount = (profileId: string) => healthMock.records.filter((r) => r.profile_id === profileId).length;
export const mockProfileId = MOCK_PROFILE_ID;
