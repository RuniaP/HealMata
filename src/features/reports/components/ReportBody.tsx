import React, { useState } from 'react';
import { Pressable } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card, NoteText, PlotChart, ProgressBar, StatusPill, type PlotSeries } from '../../../components';
import { colors, spacing, typography } from '../../../theme';
import { addDays } from '../../../utils/dateTime';
import type { DailySummary, ReportDto } from '../types';
import { R, cooccurrenceText, coverageLabel, dailySymptomText, fatigueDaysText, fmt, overviewText, sleepAverageText, sleepComparison, symptomDaysText } from '../utils/reportText';

type Props = { report: Pick<ReportDto, 'analysis' | 'previous' | 'medicine'> & { ai?: ReportDto['ai'] }; /** Xem trước: ẩn bảng nguồn từng ngày. */ preview?: boolean; footer?: React.ReactNode };

/** Dãy giá trị theo từng ngày của kỳ (ngày trống là null). */
function series(daily: DailySummary[], from: string, days: number, pick: (d: DailySummary) => number | null): (number | null)[] {
  const byDate = new Map(daily.map((d) => [d.date, d]));
  return Array.from({ length: days }, (_, i) => {
    const d = byDate.get(addDays(from, i));
    return d ? pick(d) : null;
  });
}

/** Chuỗi điểm theo ngày cho biểu đồ đường (ngày trống là null, không nối). */
function line(daily: DailySummary[], from: string, days: number, pick: (d: DailySummary) => number | null): PlotSeries[] {
  return [{ points: series(daily, from, days, pick).map((v, i) => (v === null ? null : { x: days > 1 ? i / (days - 1) : 0.5, y: v })) }];
}

/** Nội dung báo cáo (prototype HM-SCR-33): dùng chung cho xem trước và báo cáo đã lưu. */
export function ReportBody({ report, preview = false, footer }: Props) {
  const [open, setOpen] = useState(false);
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
  const ai = report.ai;
  return (
    <>
      {ai ? (
        <Card>
          <Text style={styles.heading}>Nhận xét của AI</Text>
          <Text style={styles.text}>{ai.summary}</Text>
          <Text style={styles.sub}>Trọng tâm</Text>
          <Text style={styles.text}>{ai.keyFocus}</Text>
          {ai.signals.map((s) => (
            <View key={s.title}>
              <Text style={styles.sub}>{s.title}</Text>
              <Text style={styles.text}>{s.detail}</Text>
            </View>
          ))}
          <Text style={styles.sub}>Gợi ý theo dõi 7 ngày tới</Text>
          {ai.next7Days.map((t) => <Text key={t} style={styles.bullet}>• {t}</Text>)}
          {ai.longerTerm.length ? <Text style={styles.sub}>Về lâu dài</Text> : null}
          {ai.longerTerm.map((t) => <Text key={t} style={styles.bullet}>• {t}</Text>)}
          <Text style={styles.sub}>Câu hỏi có thể trao đổi với chuyên gia</Text>
          {ai.questions.map((t) => <Text key={t} style={styles.bullet}>• {t}</Text>)}
          <NoteText>{ai.disclaimer}</NoteText>
        </Card>
      ) : null}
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
        <View style={styles.scoreWrap}>
          <View style={styles.ring}>
            <Text style={styles.ringNumber}>{a.score === null ? '—' : a.score}</Text>
            <Text style={styles.ringUnit}>/100</Text>
          </View>
          <View style={styles.bars}>
            {R.categories.map((c, i) => {
              const v = a.categoryScores[i];
              return (
                <View key={c} style={styles.barRow}>
                  <View style={styles.barHead}>
                    <Text style={styles.scoreLabel}>{c}</Text>
                    <Text style={styles.scoreValueBold}>{v === null ? '—' : Math.round(v)}</Text>
                  </View>
                  <ProgressBar value={v === null ? 0 : v / 100} label={c} />
                </View>
              );
            })}
          </View>
        </View>
        <NoteText>{R.scoreNote}</NoteText>
      </Card>

      <Card>
        <Text style={styles.heading}>{R.trendTitle}</Text>
        <Text style={styles.sub}>{R.sleepChart}</Text>
        <PlotChart connect series={line(a.daily, from, days, (d) => d.sleepHours)} yMin={0} yMax={12} ticks={[0, 5, 10]} xLabels={[from.slice(5), to.slice(5)]} height={110} />
        <Text style={styles.sub}>{R.feelingChart}</Text>
        <PlotChart connect series={line(a.daily, from, days, (d) => d.feeling)} yMin={1} yMax={5} ticks={[1, 3, 5]} xLabels={[from.slice(5), to.slice(5)]} height={90} />
        <Text style={styles.sub}>{R.symptomChart}</Text>
        <PlotChart connect series={line(a.daily, from, days, (d) => (d.symptoms.length > 0 ? d.symptoms.length : d.noSymptom ? 0 : null))} yMin={0} yMax={3} ticks={[0, 1, 2, 3]} xLabels={[from.slice(5), to.slice(5)]} height={90} />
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
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen((v) => !v)} style={styles.accordion}>
          <Text style={styles.heading}>{R.sources}</Text>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={22} color={colors.textSecondary} />
        </Pressable>
        {open ? (
          <>
            <StatusPill label={coverageLabel(a.covered, days)} tone="success" />
            <View style={styles.noteBox}><Text style={styles.noteText}>{R.sourceNote}</Text></View>
            <View style={styles.noteBox}><Text style={styles.noteText}>{R.scoreFormula}</Text></View>
            {!preview ? (
              <>
                <View style={[styles.tr, styles.th]}>
                  <Text style={[styles.c1, styles.head]}>Ngày</Text>
                  <Text style={[styles.c2, styles.head]}>Ngủ (giờ)</Text>
                  <Text style={[styles.c3, styles.head]}>Căng thẳng</Text>
                  <Text style={[styles.c4, styles.head]}>Biểu hiện</Text>
                </View>
                {a.daily.map((d) => (
                  <View key={d.date} style={styles.tr}>
                    <Text style={styles.c1}>{d.date.slice(5)}</Text>
                    <Text style={styles.c2}>{d.sleepHours === null ? '—' : fmt(d.sleepHours)}</Text>
                    <Text style={styles.c3}>{d.stress ?? '—'}</Text>
                    <Text style={styles.c4}>{dailySymptomText(d)}</Text>
                  </View>
                ))}
              </>
            ) : null}
          </>
        ) : null}
      </Card>
      {footer}
    </>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  sub: { ...typography.lead, color: colors.textPrimary, fontWeight: '600', marginTop: spacing.smMd, marginBottom: 2 },
  text: { ...typography.lead, color: colors.textPrimary, marginBottom: spacing.xs ?? 4 },
  bullet: { ...typography.lead, color: colors.textPrimary, marginBottom: 2 },
  scoreWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginVertical: spacing.sm },
  ring: { width: 92, height: 92, borderRadius: 46, borderWidth: 9, borderColor: colors.ringArc, alignItems: 'center', justifyContent: 'center' },
  ringNumber: { ...typography.heading, fontSize: 26, color: colors.primaryDark },
  ringUnit: { ...typography.caption, color: colors.textSecondary },
  bars: { flex: 1, gap: spacing.sm },
  barRow: { gap: 4 },
  barHead: { flexDirection: 'row', justifyContent: 'space-between' },
  scoreValueBold: { ...typography.label, color: colors.textPrimary, fontWeight: '700' },
  accordion: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  noteBox: { backgroundColor: colors.mint, borderRadius: 12, padding: spacing.smMd, marginTop: spacing.sm },
  noteText: { ...typography.label, color: colors.textSecondary },
  tr: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider },
  th: { marginTop: spacing.smMd },
  head: { color: colors.textSecondary },
  c1: { width: '16%', ...typography.label, color: colors.textPrimary },
  c2: { width: '20%', ...typography.label, color: colors.textPrimary },
  c3: { width: '24%', ...typography.label, color: colors.textPrimary },
  c4: { flex: 1, ...typography.label, color: colors.textPrimary, textAlign: 'right' },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, gap: spacing.sm },
  scoreLabel: { ...typography.lead, color: colors.textSecondary },
  scoreValue: { ...typography.lead, color: colors.textPrimary, flexShrink: 1, textAlign: 'right' },
});
