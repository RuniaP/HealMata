import { useTranslation } from '../i18n/language';
import React, { forwardRef, useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, radius, sizes, spacing, typography } from '../theme';
import { useKeyboardField } from './KeyboardAwareScrollView';

type Props = TextInputProps & {
  label: string;
  error?: string | null;
  right?: React.ReactNode;
};

export const AuthInput = forwardRef<TextInput, Props>(function AuthInput(
  { label, error, right, onFocus, onBlur, style, ...rest },
  ref,
) {
  const tr = useTranslation();
  const [focused, setFocused] = useState(false);
  const box = useKeyboardField(focused);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{tr(label)}</Text>
      <View ref={box} collapsable={false} style={[styles.box, focused && styles.boxFocused, !!error && styles.boxError]}>
        <TextInput
          {...rest}
          placeholder={rest.placeholder ? tr(rest.placeholder) : rest.placeholder}
          ref={ref}
          accessibilityLabel={tr(label)}
          style={[styles.input, rest.multiline && styles.multiline, style]}
          placeholderTextColor={colors.textDisabled}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
        />
        {right}
      </View>
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {tr(error)}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  field: { marginBottom: spacing.md },
  label: { ...typography.label, color: colors.textLabel, marginBottom: spacing.sm - 1 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: sizes.input.height,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.smMd,
  },
  boxFocused: { borderColor: colors.focusRing, borderWidth: 2, paddingHorizontal: spacing.smMd - 1 },
  boxError: { borderColor: colors.error },
  input: { flex: 1, ...typography.body, color: colors.textPrimary, paddingVertical: spacing.smMd - 2 },
  multiline: { maxHeight: sizes.input.height * 3, textAlignVertical: 'top' },
  error: { ...typography.fieldError, color: colors.error, marginTop: spacing.xs },
});
