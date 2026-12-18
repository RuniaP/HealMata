import { getApiLocale } from '../../../i18n/language';
// Flow 04 của back-end nhóm: GET /profiles/{id}/analysis (phân tích nhiều kỳ, tính ở server).
import { apiClient } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import type { DailySummary, ReportAnalysis, ReportRange } from '../types';

type Point = { date: string; feeling: number | null; sleep_hours: number | null; sleep_quality: number | null; activity_minutes: number | null; stress: number | null; symptom: string | null };
type BeAnalysis = {
  coverage: { answered_days: number; checkin_count: number };
  summary_stats: { avg_sleep_hours: number | null; symptom_with_high_stress_days: number };
  symptom_days: { symptom: string; days: number }[];
  tracking_score: { score: number | null; sleep_quality_score: number | null; activity_score: number | null; feeling_score: number | null; relaxation_score: number | null };
  daily_series: Point[];
};

const days = (a: BeAnalysis, code: string) => a.symptom_days.find((s) => s.symptom === code)?.days ?? 0;

export function toReportAnalysis(range: ReportRange, a: BeAnalysis): ReportAnalysis {
  const daily: DailySummary[] = a.daily_series
    .filter((d) => [d.feeling, d.sleep_hours, d.sleep_quality, d.activity_minutes, d.stress, d.symptom].some((v) => v != null))
    .map((d) => ({
      date: d.date, sleepHours: d.sleep_hours, sleepQuality: d.sleep_quality, activityMinutes: d.activity_minutes, feeling: d.feeling, stress: d.stress,
      symptoms: d.symptom && d.symptom !== 'none' ? [d.symptom] : [], noSymptom: d.symptom === 'none',
    }));
  const t = a.tracking_score;
  return {
    range,
    records: a.coverage.checkin_count,
    covered: a.coverage.answered_days,
    sleep: a.summary_stats.avg_sleep_hours,
    sleepCount: daily.filter((d) => d.sleepHours != null).length,
    headaches: days(a, 'headache'),
    fatigue: days(a, 'fatigue'),
    cooccurrence: a.summary_stats.symptom_with_high_stress_days,
    categoryScores: [t.sleep_quality_score, t.activity_score, t.feeling_score, t.relaxation_score],
    score: t.score,
    daily,
  };
}

export async function getServerAnalysis(profileId: string, range: ReportRange): Promise<ReportAnalysis> {
  const res = await apiClient.get<BeAnalysis>(`/profiles/${encodeURIComponent(profileId)}/analysis`, {
    requiresAuth: true,
    accessToken: await tokenStorageService.getAccessToken(),
    query: { period_days: range.days, end_date: range.to, locale: getApiLocale() },
  });
  return toReportAnalysis(range, res);
}
