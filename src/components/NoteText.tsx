import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme';

/** Khối ghi chú nhỏ (lưu ý dưới form hoặc dưới tóm tắt). */
export function NoteText({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.box}>
      <Text style={styles.text}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.mint, borderRadius: radius.md, padding: spacing.smMd, marginVertical: spacing.sm },
  text: { ...typography.label, color: colors.textSecondary },
});
