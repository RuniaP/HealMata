import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, safeArea, sizes, typography } from '../theme';

type Props = { title?: string; onBack?: () => void; right?: React.ReactNode };

export function ScreenHeader({ title, onBack, right }: Props) {
  return (
    <View style={styles.row}>
      {onBack ? (
        <Pressable accessibilityLabel="Quay lại" onPress={onBack} style={styles.back} hitSlop={8}>
          <Ionicons name="chevron-back" size={sizes.headerButton.icon} color={colors.primary} />
        </Pressable>
      ) : null}
      {title ? <Text style={styles.title}>{title}</Text> : <View style={styles.spacer} />}
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: safeArea.horizontalScreenPadding,
    gap: 7,
  },
  back: { width: sizes.headerButton.size, height: sizes.headerButton.size, alignItems: 'center', justifyContent: 'center' },
  title: { ...typography.title, color: colors.textPrimary, flex: 1 },
  spacer: { flex: 1 },
});
