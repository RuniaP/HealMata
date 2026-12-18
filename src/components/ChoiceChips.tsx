import { useTranslation } from '../i18n/language';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, sizes, spacing, typography } from '../theme';

type Option<T extends string | number> = { value: T; label: string };

type Props<T extends string | number> = {
  label?: string;
  options: Option<T>[];
  personalLabels?: boolean;
  /** Chọn một: truyền `value`. Chọn nhiều: truyền `values` (onChange được gọi cho từng mục bấm). */
  value?: T;
  values?: T[];
  onChange: (next: T) => void;
  error?: string | null;
  disabled?: boolean;
};

/** Ô chọn dạng dropdown (kiểu lặp, chỉ số, nguồn dữ liệu, ngày trong tuần...). Tên cũ giữ lại để các màn không phải đổi. */
export function ChoiceChips<T extends string | number>({ label, options, personalLabels, value, values, onChange, error, disabled }: Props<T>) {
  const tr = useTranslation();
  const [open, setOpen] = useState(false);
  const optionText = (name: string) => personalLabels ? name : tr(name);
  const multi = !!values;
  const isSelected = (v: T) => (values ? values.includes(v) : value === v);
  const shown = options.filter((o) => isSelected(o.value)).map((o) => optionText(o.label)).join(', ');
  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{tr(label)}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr(label)}
        disabled={disabled}
        onPress={() => setOpen((o) => !o)}
        style={[styles.field, !!error && styles.fieldError, disabled && styles.disabled]}
      >
        <Text numberOfLines={1} style={[styles.value, !shown && styles.placeholder]}>{shown || tr('Chọn')}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={sizes.icon.md} color={colors.textSecondary} />
      </Pressable>
      {error ? <Text style={styles.error}>{tr(error)}</Text> : null}
      {open ? (
        <View style={styles.menu}>
          <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {options.map((o) => {
              const selected = isSelected(o.value);
              return (
                <Pressable
                  key={String(o.value)}
                  accessibilityRole={multi ? 'checkbox' : 'radio'}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    onChange(o.value);
                    if (!multi) setOpen(false);
                  }}
                  style={[styles.option, selected && styles.optionSelected]}
                >
                  <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{optionText(o.label)}</Text>
                  {selected ? <Ionicons name="checkmark" size={sizes.icon.md} color={colors.primary} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  label: { ...typography.label, color: colors.textLabel, marginBottom: spacing.sm - 1 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: sizes.input.height,
    paddingHorizontal: spacing.smMd,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  fieldError: { borderColor: colors.error },
  value: { flex: 1, ...typography.body, color: colors.textPrimary },
  placeholder: { color: colors.textDisabled },
  disabled: { opacity: 0.48 },
  error: { ...typography.fieldError, color: colors.error, marginTop: spacing.xs },
  menu: { maxHeight: 240, marginTop: spacing.xs, padding: spacing.xs, borderRadius: radius.input, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingHorizontal: spacing.md, borderRadius: radius.input },
  optionSelected: { backgroundColor: colors.mint },
  optionText: { ...typography.body, color: colors.textPrimary },
  optionTextSelected: { color: colors.primaryDark },
});
