import { useTranslation } from '../i18n/language';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, sizes, spacing, typography } from '../theme';

type Props = { label: string; checked: boolean; onChange: (v: boolean) => void; error?: string | null };

export function CheckboxRow({ label, checked, onChange, error }: Props) {
  const tr = useTranslation();
  return (
    <View style={styles.wrap}>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} style={styles.row} onPress={() => onChange(!checked)}>
        <Ionicons
          name={checked ? 'checkbox' : 'square-outline'}
          size={sizes.icon.md + 2}
          color={checked ? colors.primary : colors.textSecondary}
        />
        <Text style={styles.label}>{tr(label)}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{tr(error)}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.smMd - 3 },
  label: { flex: 1, ...typography.label, color: colors.textLabel },
  error: { ...typography.fieldError, color: colors.error, marginTop: spacing.xs },
});
