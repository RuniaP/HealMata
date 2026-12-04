import type { ReportDto } from '../types';
import { R, coverageLabel, cooccurrenceText, dailySymptomText, fatigueDaysText, fmt, overviewText, periodLabel, rangeLabel, sleepAverageText, sleepComparison, symptomDaysText } from './reportText';

/** Bản văn bản của báo cáo để đưa ra ngoài app (khay chia sẻ). Cùng nội dung với màn hình, không kèm hình. */
export function buildReportText(report: ReportDto): string {
  const a = report.analysis;
  if (!a) return `${R.title} ${report.id}`;
  const lines: string[] = [
    `${R.title} · ${report.ownerName}`,
    `${periodLabel(a.range.days)} · ${rangeLabel(a.range)}`,
    `Mã báo cáo ${report.id} · tạo lúc ${report.createdAt} · ${R.mockLabel}`,
    '',
    R.overview.toUpperCase(),
    overviewText(a.range.days, a.records, a.covered),
    '',
    R.findings,
    ...(a.sleep !== null ? [`- ${sleepAverageText(a.sleep, a.sleepCount)}`] : []),
    `- ${symptomDaysText(a.headaches)}`,
    `- ${fatigueDaysText(a.fatigue)}`,
    '',
    R.focus,
    R.focusText,
    '',
    `${R.scoreTitle.toUpperCase()}: ${a.score === null ? R.notEnough : `${a.score}/100`}`,
    ...R.categories.map((c, i) => `- ${c}: ${a.categoryScores[i] === null ? '—' : Math.round(a.categoryScores[i] as number)}`),
    R.scoreNote,
    '',
    R.trendTitle.toUpperCase(),
    sleepComparison(report),
    R.coverageNote,
    '',
    R.signals.toUpperCase(),
    R.signalsText,
    R.prediction,
    R.predictionText,
    R.clinicalNote,
    '',
    R.factors.toUpperCase(),
    cooccurrenceText(a.cooccurrence),
    R.factorsNote,
    '',
    R.plan.toUpperCase(),
    R.shortTerm,
    `- ${R.plan1}`,
    `- ${R.plan2}`,
    R.longTerm,
    `- ${R.plan3}`,
    `- ${R.plan4}`,
    '',
    R.sources.toUpperCase(),
    coverageLabel(a.covered, a.range.days),
    R.sourceNote,
    R.scoreFormula,
    `Phân tích: ${report.analyzer} · Múi giờ: ${report.timezone}`,
    'Ngày | Ngủ (giờ) | Căng thẳng (1–5) | Biểu hiện',
    ...a.daily.map((d) => `${d.date.slice(5)} | ${d.sleepHours ?? '—'} | ${d.stress ?? '—'} | ${dailySymptomText(d)}`),
  ];
  if (report.medicine) lines.push('', 'THUỐC', `Số lịch thuốc: ${report.medicine.schedules}`, `Số sự kiện thuốc: ${report.medicine.events}`);
  lines.push('', R.snapshotNote);
  return lines.join('\n');
}

export { fmt };
