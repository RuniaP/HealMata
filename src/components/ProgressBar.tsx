import { useTranslation } from '../i18n/language';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius } from '../theme';

type Props = { value: number; label?: string };

/** Thanh tiến độ (0 → 1), ví dụ câu thứ mấy trong lượt hỏi đáp. */
export function ProgressBar({ value, label }: Props) {
  const tr = useTranslation();
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={tr(label)} accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }} style={styles.track}>
      <View style={[styles.fill, { width: `${pct * 100}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: radius.pill, backgroundColor: colors.divider, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.primaryDark },
});
