import { useTranslation } from '../i18n/language';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../theme';

type Props = { title: string; actionLabel?: string; onActionPress?: () => void };

export function SectionHeading({ title, actionLabel, onActionPress }: Props) {
  const tr = useTranslation();
  return (
    <View style={styles.row}>
      <Text accessibilityRole="header" style={styles.title}>
        {tr(title)}
      </Text>
      {actionLabel && onActionPress ? (
        <Pressable accessibilityRole="link" hitSlop={8} onPress={onActionPress}>
          <Text style={styles.action}>{tr(actionLabel)}</Text>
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
