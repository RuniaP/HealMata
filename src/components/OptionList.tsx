import { useTranslation } from '../i18n/language';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme';

type Option = { value: string; label: string };
type Props = { options: Option[]; value?: string; onChange: (value: string) => void; error?: string | null; disabled?: boolean };

/** Danh sách lựa chọn dạng thẻ có nút tròn (chọn một), dùng cho câu hỏi trắc nghiệm. */
export function OptionList({ options, value, onChange, error, disabled }: Props) {
  const tr = useTranslation();
  return (
    <View accessibilityRole="radiogroup" style={styles.wrap}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => [styles.option, selected && styles.selected, pressed && styles.pressed]}
          >
            <View style={[styles.radio, selected && styles.radioSelected]}>{selected ? <View style={styles.dot} /> : null}</View>
            <Text style={[styles.label, selected && styles.labelSelected]}>{tr(o.label)}</Text>
          </Pressable>
        );
      })}
      {error ? <Text style={styles.error}>{tr(error)}</Text> : null}
    </View>
  );
}

const RADIO = 22;

const styles = StyleSheet.create({
  wrap: { gap: spacing.smMd - 2, marginBottom: spacing.md },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.smMd,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.mint },
  pressed: { opacity: 0.85 },
  radio: { width: RADIO, height: RADIO, borderRadius: RADIO / 2, borderWidth: 1.5, borderColor: colors.textSecondary, alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderColor: colors.primary },
  dot: { width: RADIO - 10, height: RADIO - 10, borderRadius: (RADIO - 10) / 2, backgroundColor: colors.primary },
  label: { ...typography.body, color: colors.textPrimary, flex: 1 },
  labelSelected: { color: colors.primaryDark },
  error: { ...typography.fieldError, color: colors.error },
});
