import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme';

type Option<T extends string | number> = { value: T; label: string };

type Props<T extends string | number> = {
  label?: string;
  options: Option<T>[];
  /** Chọn một: truyền `value`. Chọn nhiều: truyền `values`. */
  value?: T;
  values?: T[];
  onChange: (next: T) => void;
  error?: string | null;
  disabled?: boolean;
};

/** Nhóm lựa chọn dạng chip (kiểu lặp, ngày trong tuần, múi giờ...). `onChange` nhận giá trị vừa bấm. */
export function ChoiceChips<T extends string | number>({ label, options, value, values, onChange, error, disabled }: Props<T>) {
  const isSelected = (v: T) => (values ? values.includes(v) : value === v);
  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.row}>
        {options.map((o) => {
          const selected = isSelected(o.value);
          return (
            <Pressable
              key={String(o.value)}
              accessibilityRole={values ? 'checkbox' : 'radio'}
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(o.value)}
              style={[styles.chip, selected && styles.chipSelected, disabled && styles.disabled]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  label: { ...typography.label, color: colors.textLabel, marginBottom: spacing.sm - 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.mint, borderColor: colors.primary },
  chipText: { ...typography.label, color: colors.textPrimary },
  chipTextSelected: { color: colors.primaryDark },
  disabled: { opacity: 0.48 },
  error: { ...typography.fieldError, color: colors.error, marginTop: spacing.xs },
});
