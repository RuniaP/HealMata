import { dateInZone } from '../../../utils/dateTime';
import type { HealthRecordDto } from '../../health/types';
import type { DailySummary, PreviousSummary, ReportAnalysis, ReportRange } from '../types';

const NUMERIC = ['sleepHours', 'sleepQuality', 'activityMinutes', 'feeling', 'stress'] as const;
type NumericKey = (typeof NUMERIC)[number];

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function average(values: (number | null)[]): number | null {
  const valid = values.filter((v): v is number => v !== null);
  return valid.length ? valid.reduce((s, v) => s + v, 0) / valid.length : null;
}

/** Chỉ các lượt hỏi đáp (CHECKIN) có đáp án, ngày theo múi giờ hồ sơ, nằm trong khoảng. */
const inRange = (records: HealthRecordDto[], range: ReportRange, tz: string) =>
  records
    .filter((r) => r.kind === 'CHECKIN' && r.answers)
    .map((r) => ({ r, date: dateInZone(r.measured_at, tz) }))
    .filter((x) => x.date >= range.from && x.date <= range.to)
    .sort((a, b) => a.r.measured_at.localeCompare(b.r.measured_at));

/**
 * Tổng hợp theo ngày. Giá trị mỗi câu trong ngày là câu trả lời hợp lệ GẦN NHẤT; ngày không có dữ liệu vẫn để trống
 * (không bù bằng 0). Biểu hiện của ngày gộp từ mọi lượt trong ngày.
 */
export function dailySummaries(records: HealthRecordDto[], range: ReportRange, tz: string): DailySummary[] {
  const byDate = new Map<string, DailySummary>();
  for (const { r, date } of inRange(records, range, tz)) {
    const day =
      byDate.get(date) ?? { date, sleepHours: null, sleepQuality: null, activityMinutes: null, feeling: null, stress: null, symptoms: [], noSymptom: false };
    const a = r.answers ?? {};
    for (const k of NUMERIC) {
      const v = num(a[k]);
      if (v !== null) (day as Record<NumericKey, number | null>)[k] = v;
    }
    if (a.symptom === 'none') day.noSymptom = true;
    else if (typeof a.symptom === 'string' && !day.symptoms.includes(a.symptom)) day.symptoms.push(a.symptom);
    byDate.set(date, day);
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Phân tích một kỳ từ các lượt hỏi đáp đã lưu. Điểm theo dõi là thang minh họa, không phải đánh giá y khoa. */
export function analyzeRange(records: HealthRecordDto[], range: ReportRange, tz: string): ReportAnalysis {
  const rows = inRange(records, range, tz);
  const daily = dailySummaries(records, range, tz);
  const sleepValues = daily.map((d) => d.sleepHours);
  const categoryScores = [
    average(daily.map((d) => (d.sleepQuality !== null ? (d.sleepQuality - 1) * 25 : null))),
    average(daily.map((d) => (d.activityMinutes !== null ? Math.min(100, (d.activityMinutes / 30) * 100) : null))),
    average(daily.map((d) => (d.feeling !== null ? (d.feeling - 1) * 25 : null))),
    average(daily.map((d) => (d.stress !== null ? (5 - d.stress) * 25 : null))),
  ];
  const stressHigh = new Set(
    rows.filter(({ r }) => typeof r.answers?.symptom === 'string' && r.answers.symptom !== 'none' && (num(r.answers.stress) ?? 0) >= 4).map((x) => x.date),
  );
  return {
    range,
    records: rows.length,
    covered: daily.length,
    sleep: average(sleepValues),
    sleepCount: sleepValues.filter((v) => v !== null).length,
    headaches: daily.filter((d) => d.symptoms.includes('headache')).length,
    fatigue: daily.filter((d) => d.symptoms.includes('fatigue')).length,
    cooccurrence: stressHigh.size,
    categoryScores,
    score: categoryScores.every((v) => v !== null) ? Math.round(average(categoryScores) as number) : null,
    daily,
  };
}

export const previousSummary = (a: ReportAnalysis): PreviousSummary => ({ sleep: a.sleep, sleepCount: a.sleepCount });

/** Mã các lượt hỏi đáp dùng làm nguồn của kỳ (để truy về lịch sử sức khỏe). */
export const sourceRecordIds = (records: HealthRecordDto[], range: ReportRange, tz: string) => inRange(records, range, tz).map((x) => x.r.record_id);
