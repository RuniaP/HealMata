import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, safeArea, spacing, typography } from '../theme';

type Props = { title: string; children?: React.ReactNode };

export function ScreenPlaceholder({ title, children }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.smMd,
    paddingHorizontal: safeArea.horizontalScreenPadding,
    backgroundColor: colors.background,
  },
  title: { ...typography.heading, color: colors.textPrimary },
});