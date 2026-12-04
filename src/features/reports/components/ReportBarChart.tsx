import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../../../theme';

type Props = { title: string; values: (number | null)[]; max: number; firstLabel: string; lastLabel: string; unit?: string };

/** Biểu đồ cột đơn giản theo ngày. Ngày không có dữ liệu để trống (không vẽ 0), giữ ý nghĩa "thiếu dữ liệu". */
export function ReportBarChart({ title, values, max, firstLabel, lastLabel, unit }: Props) {
  const filled = values.filter((v) => v !== null).length;
  return (
    <View style={styles.wrap} accessible accessibilityLabel={`${title}: ${filled} trên ${values.length} ngày có dữ liệu`}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.bars}>
        {values.map((v, i) => (
          <View key={i} style={styles.slot}>
            {v === null ? null : <View style={[styles.bar, { height: `${Math.max(4, Math.min(100, (v / max) * 100))}%` }]} />}
          </View>
        ))}
      </View>
      <View style={styles.axis}>
        <Text style={styles.axisText}>{firstLabel}</Text>
        <Text style={styles.axisText}>{unit ? `${filled} ngày · ${unit}` : `${filled} ngày có dữ liệu`}</Text>
        <Text style={styles.axisText}>{lastLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: spacing.smMd },
  title: { ...typography.lead, color: colors.textPrimary, marginBottom: spacing.xs ?? 4 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', height: 72, gap: 1 },
  slot: { flex: 1, height: '100%', justifyContent: 'flex-end', backgroundColor: colors.mint, borderRadius: 2 },
  bar: { backgroundColor: colors.primary, borderRadius: 2 },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  axisText: { ...typography.label, color: colors.textSecondary },
});
