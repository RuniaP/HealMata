import { useTranslation } from '../i18n/language';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme';

type Props = { label: string; tone?: 'success' | 'warn' };

/** Nhãn trạng thái nhỏ có chấm tròn (ví dụ "Chưa xác nhận", "Đã xác nhận"). */
export function StatusPill({ label, tone = 'success' }: Props) {
  const tr = useTranslation();
  const fg = tone === 'warn' ? colors.warning : colors.success;
  return (
    <View style={[styles.pill, { backgroundColor: tone === 'warn' ? colors.warningSurface : colors.successSurface }]}>
      <View style={[styles.dot, { backgroundColor: fg }]} />
      <Text style={[styles.text, { color: fg }]}>{tr(label)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs + 2,
    borderRadius: radius.pill,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.smMd,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  text: { ...typography.label },
});
