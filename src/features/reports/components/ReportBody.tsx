import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card, NoteText, StatusPill } from '../../../components';
import { colors, spacing, typography } from '../../../theme';
import { addDays } from '../../../utils/dateTime';
import type { DailySummary, ReportDto } from '../types';
import { R, cooccurrenceText, coverageLabel, dailySymptomText, fatigueDaysText, fmt, overviewText, sleepAverageText, sleepComparison, symptomDaysText } from '../utils/reportText';
import { ReportBarChart } from './ReportBarChart';

type Props = { report: Pick<ReportDto, 'analysis' | 'previous' | 'medicine'>; /** Xem trước: ẩn bảng nguồn từng ngày. */ preview?: boolean; footer?: React.ReactNode };

/** Dãy giá trị theo từng ngày của kỳ (ngày trống là null). */
function series(daily: DailySummary[], from: string, days: number, pick: (d: DailySummary) => number | null): (number | null)[] {
  const byDate = new Map(daily.map((d) => [d.date, d]));
  return Array.from({ length: days }, (_, i) => {
    const d = byDate.get(addDays(from, i));
    return d ? pick(d) : null;
  });
}

/** Nội dung báo cáo (prototype HM-SCR-33): dùng chung cho xem trước và báo cáo đã lưu. Tóm tắt theo dữ liệu, không chẩn đoán. */
export function ReportBody({ report, preview = false, footer }: Props) {
  const a = report.analysis;
  if (!a) return null;
  if (a.covered === 0) {
    return (
      <Card>
        <NoteText>{R.noData}</NoteText>
      </Card>
    );
  }
  const { from, to, days } = a.range;
  return (
    <>
      <Card>
        <Text style={styles.heading}>{R.overview}</Text>
        <Text style={styles.text}>{overviewText(days, a.records, a.covered)}</Text>
        <Text style={styles.sub}>{R.findings}</Text>
        {a.sleep !== null ? <Text style={styles.bullet}>• {sleepAverageText(a.sleep, a.sleepCount)}</Text> : null}
        <Text style={styles.bullet}>• {symptomDaysText(a.headaches)}</Text>
        <Text style={styles.bullet}>• {fatigueDaysText(a.fatigue)}</Text>
        <Text style={styles.sub}>{R.focus}</Text>
        <Text style={styles.text}>{R.focusText}</Text>
      </Card>

      <Card>
        <Text style={styles.heading}>{R.scoreTitle}</Text>
        <StatusPill label={a.score === null ? R.notEnough : `${a.score}/100`} tone={a.score === null ? 'warn' : 'success'} />
        {R.categories.map((c, i) => (
          <View key={c} style={styles.scoreRow}>
            <Text style={styles.scoreLabel}>{c}</Text>
            <Text style={styles.scoreValue}>{a.categoryScores[i] === null ? '—' : Math.round(a.categoryScores[i] as number)}</Text>
          </View>
        ))}
        <NoteText>{R.scoreNote}</NoteText>
      </Card>

      <Card>
        <Text style={styles.heading}>{R.trendTitle}</Text>
        <ReportBarChart title={R.sleepChart} values={series(a.daily, from, days, (d) => d.sleepHours)} max={12} firstLabel={from.slice(5)} lastLabel={to.slice(5)} unit="giờ" />
        <ReportBarChart title={R.feelingChart} values={series(a.daily, from, days, (d) => d.feeling)} max={5} firstLabel={from.slice(5)} lastLabel={to.slice(5)} />
        <ReportBarChart title={R.symptomChart} values={series(a.daily, from, days, (d) => (d.symptoms.length > 0 ? d.symptoms.length : d.noSymptom ? 0 : null))} max={3} firstLabel={from.slice(5)} lastLabel={to.slice(5)} />
        <Text style={styles.text}>{sleepComparison(report as Pick<ReportDto, 'analysis' | 'previous'>)}</Text>
        <NoteText>{R.coverageNote}</NoteText>
      </Card>

      <Card>
        <Text style={styles.heading}>{R.signals}</Text>
        <Text style={styles.text}>{R.signalsText}</Text>
        <Text style={styles.sub}>{R.prediction}</Text>
        <Text style={styles.text}>{R.predictionText}</Text>
        <NoteText>{R.clinicalNote}</NoteText>
      </Card>

      <Card>
        <Text style={styles.heading}>{R.factors}</Text>
        <Text style={styles.text}>{cooccurrenceText(a.cooccurrence)}</Text>
        <NoteText>{R.factorsNote}</NoteText>
      </Card>

      <Card>
        <Text style={styles.heading}>{R.plan}</Text>
        <Text style={styles.sub}>{R.shortTerm}</Text>
        <Text style={styles.bullet}>• {R.plan1}</Text>
        <Text style={styles.bullet}>• {R.plan2}</Text>
        <Text style={styles.sub}>{R.longTerm}</Text>
        <Text style={styles.bullet}>• {R.plan3}</Text>
        <Text style={styles.bullet}>• {R.plan4}</Text>
      </Card>

      {report.medicine ? (
        <Card>
          <Text style={styles.heading}>Thuốc trong kỳ</Text>
          <Text style={styles.text}>{`${report.medicine.schedules} lịch thuốc · ${report.medicine.events} sự kiện ghi nhận`}</Text>
        </Card>
      ) : null}

      <Card>
        <Text style={styles.heading}>{R.forward}</Text>
        <Text style={styles.text}>{R.forwardText}</Text>
      </Card>

      <Card>
        <Text style={styles.heading}>{R.sources}</Text>
        <StatusPill label={coverageLabel(a.covered, days)} tone="success" />
        <NoteText>{R.sourceNote}</NoteText>
        <NoteText>{R.scoreFormula}</NoteText>
        {!preview
          ? a.daily.map((d) => (
              <View key={d.date} style={styles.scoreRow}>
                <Text style={styles.scoreLabel}>{d.date.slice(5)}</Text>
                <Text style={styles.scoreValue}>{`${d.sleepHours === null ? '—' : fmt(d.sleepHours)} giờ · ${d.stress ?? '—'} · ${dailySymptomText(d)}`}</Text>
              </View>
            ))
          : null}
        {footer}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  sub: { ...typography.lead, color: colors.textPrimary, fontWeight: '600', marginTop: spacing.smMd, marginBottom: 2 },
  text: { ...typography.lead, color: colors.textPrimary, marginBottom: spacing.xs ?? 4 },
  bullet: { ...typography.lead, color: colors.textPrimary, marginBottom: 2 },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, gap: spacing.sm },
  scoreLabel: { ...typography.lead, color: colors.textSecondary },
  scoreValue: { ...typography.lead, color: colors.textPrimary, flexShrink: 1, textAlign: 'right' },
});
