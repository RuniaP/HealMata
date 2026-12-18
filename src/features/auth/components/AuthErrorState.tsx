import { useTranslation } from '../../../i18n/language';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../../../theme';

type Props = { message?: string | null };

/** Khối hiển thị lỗi API của Auth (UX-004, ERR-001..009). */
export function AuthErrorState({ message }: Props) {
  const tr = useTranslation();
  if (!message) return null;
  return (
    <View accessibilityLiveRegion="polite" style={styles.box}>
      <Text style={styles.text}>{tr(message)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.errorSurface,
    borderColor: colors.errorBorder,
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing.smMd,
    marginBottom: spacing.md,
  },
  text: { ...typography.fieldError, color: colors.error },
});
