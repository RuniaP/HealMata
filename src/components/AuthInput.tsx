import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, radius, sizes, spacing, typography } from '../theme';

type Props = TextInputProps & {
  label: string;
  error?: string | null;
  right?: React.ReactNode;
};

export function AuthInput({ label, error, right, onFocus, onBlur, style, ...rest }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, focused && styles.boxFocused, !!error && styles.boxError]}>
        <TextInput
          {...rest}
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
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: spacing.md },
  label: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.sm - 1 },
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
  boxFocused: { borderColor: colors.primary },
  boxError: { borderColor: colors.error },
  input: { flex: 1, ...typography.body, color: colors.textPrimary, paddingVertical: spacing.smMd },
  error: { ...typography.caption, color: colors.error, marginTop: spacing.xs },
});
