import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../theme';

type Props = { rows: [label: string, value: string][] };

/** Danh sách "nhãn : giá trị" (tóm tắt lịch, chi tiết lần dùng...). */
export function SummaryList({ rows }: Props) {
  return (
    <View>
      {rows.map(([label, value], i) => (
        <View key={label} style={[styles.row, i < rows.length - 1 && styles.divider]}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.value}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md, paddingVertical: spacing.smMd - 2 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  label: { ...typography.label, color: colors.textSecondary, flexShrink: 0 },
  value: { ...typography.label, color: colors.textPrimary, flex: 1, textAlign: 'right' },
});
