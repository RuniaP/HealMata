import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from './ScreenContainer';
import { colors, spacing, typography } from '../theme';

type Props = { title: string; children?: React.ReactNode };

export function ScreenPlaceholder({ title, children }: Props) {
  return (
    <ScreenContainer edges={['top']} scroll={false}>
      <View style={styles.center}>
        <Text style={styles.title}>{title}</Text>
        {children}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.smMd },
  title: { ...typography.heading, color: colors.textPrimary },
});
