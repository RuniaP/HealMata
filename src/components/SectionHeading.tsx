import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../theme';

type Props = { title: string; actionLabel?: string; onActionPress?: () => void };

/** Tiêu đề từng khối trong màn, có thể kèm liên kết bên phải ("Xem tất cả"). */
export function SectionHeading({ title, actionLabel, onActionPress }: Props) {
  return (
    <View style={styles.row}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {actionLabel && onActionPress ? (
        <Pressable accessibilityRole="link" hitSlop={8} onPress={onActionPress}>
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.smMd,
  },
  title: { ...typography.title, color: colors.textPrimary },
  action: { ...typography.button, color: colors.primaryDark },
});
