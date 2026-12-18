import { useTranslation } from '../../../i18n/language';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../../../theme';
import type { ChartDay } from '../utils/healthChart';

type Props = { days: ChartDay[]; unit: string; seriesNames: string[] };

const CHART_HEIGHT = 120;
const SERIES_COLORS = [colors.primary, colors.ringArc];

/** Biểu đồ cột đơn giản theo ngày. */
export function WeekChart({ days, unit, seriesNames }: Props) {
  const tr = useTranslation();
  const all = days.flatMap((d) => d.values ?? []);
  const hi = all.length ? Math.max(...all) * 1.05 : 1;
  const lo = all.length ? Math.max(0, Math.min(...all) * 0.8) : 0;
  const barHeight = (v: number) => Math.max(8, ((v - lo) / Math.max(hi - lo, 1)) * CHART_HEIGHT);

  const summary = days.map((d) => `${d.label}: ${d.values ? d.text : tr('chưa có dữ liệu')}`).join('; ');

  return (
    <View accessible accessibilityLabel={tr(`Biểu đồ ${unit}. ${summary}`)}>
      <View style={styles.row}>
        {days.map((d) => (
          <View key={d.date} style={styles.col}>
            <View style={styles.bars}>
              {d.values ? (
                d.values.map((v, i) => <View key={i} style={[styles.bar, { height: barHeight(v), backgroundColor: SERIES_COLORS[i] ?? colors.primary }]} />)
              ) : (
                <Text style={styles.gap}>—</Text>
              )}
            </View>
            <Text style={styles.value} numberOfLines={1}>
              {tr(d.text)}
            </Text>
            <Text style={styles.day}>{tr(d.label)}</Text>
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        {seriesNames.map((n, i) => (
          <View key={n} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: SERIES_COLORS[i] ?? colors.primary }]} />
            <Text style={styles.legendText}>{tr(n)}</Text>
          </View>
        ))}
        <Text style={styles.legendText}>{tr('Đơn vị')} {tr(unit)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm },
  col: { flex: 1, alignItems: 'center' },
  bars: { height: CHART_HEIGHT, flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  bar: { width: 9, borderRadius: 4 },
  gap: { ...typography.subtitle, color: colors.textDisabled, alignSelf: 'center' },
  value: { ...typography.caption, color: colors.textPrimary, marginTop: spacing.xs },
  day: { ...typography.caption, color: colors.textSecondary },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.smMd },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  swatch: { width: 10, height: 10, borderRadius: 5 },
  legendText: { ...typography.caption, color: colors.textSecondary },
});
