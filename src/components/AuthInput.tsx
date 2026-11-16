import React, { forwardRef, useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, radius, sizes, spacing, typography } from '../theme';

type Props = TextInputProps & {
  label: string;
  error?: string | null;
  right?: React.ReactNode;
};

export const AuthInput = forwardRef<TextInput, Props>(function AuthInput(
  { label, error, right, onFocus, onBlur, style, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, focused && styles.boxFocused, !!error && styles.boxError]}>
        <TextInput
          {...rest}
          ref={ref}
          accessibilityLabel={label}
          style={[styles.input, style]}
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
          {error}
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
  error: { ...typography.fieldError, color: colors.error, marginTop: spacing.xs },
});
