import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppIcon, type AppIconName } from './AppIcon';
import { colors, radius, sizes, spacing, typography } from '../theme';

type Props = {
  icon: AppIconName;
  title: string;
  subtitle?: string;
  onPress: () => void;
  isLast?: boolean;
  /** Thay mũi tên bên phải (ví dụ dấu chọn hoặc nhãn trạng thái). */
  trailing?: React.ReactNode;
};

/** Dòng menu có icon, tiêu đề, mô tả và mũi tên (danh sách trong màn Cá nhân, Trợ giúp...). */
export function MenuRow({ icon, title, subtitle, onPress, isLast, trailing }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      onPress={onPress}
      style={({ pressed }) => [styles.row, !isLast && styles.divider, pressed && styles.pressed]}
    >
      <View style={styles.iconBox}>
        <AppIcon name={icon} size={sizes.icon.md} color={colors.primaryDark} />
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {trailing ?? <Ionicons name="chevron-forward" size={sizes.icon.md} color={colors.textSecondary} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.smMd,
    minHeight: 64,
    paddingVertical: spacing.smMd,
    paddingHorizontal: spacing.md,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  pressed: { backgroundColor: colors.mint },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  title: { ...typography.subtitle, color: colors.textPrimary },
  subtitle: { ...typography.label, color: colors.textSecondary },
});
