import { useTranslation } from '../i18n/language';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, sizes, spacing, typography } from '../theme';

type Props = {
  /** Số hiển thị lớn (ví dụ số lần ghi nhận). */
  value?: string | number;
  icon?: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
};

/** Ô thống kê/lối tắt nhỏ trong lưới 3 cột (Theo dõi của bạn). */
export function StatTile({ value, icon, label, onPress }: Props) {
  const tr = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value !== undefined ? `${value} ${tr(label)}` : tr(label)}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <View style={styles.top}>
        {icon ? (
          <Ionicons name={icon} size={sizes.icon.lg} color={colors.primaryDark} />
        ) : (
          <Text style={styles.value}>{value}</Text>
        )}
      </View>
      <Text style={styles.label}>{tr(label)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minHeight: 96,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.mint },
  top: { height: 34, alignItems: 'center', justifyContent: 'center' },
  value: { ...typography.hero, color: colors.primaryDark },
  label: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
});
