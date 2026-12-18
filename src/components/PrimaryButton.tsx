import { useTranslation } from '../i18n/language';
import React from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, sizes, spacing, typography } from '../theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'brand';

type Props = {
  title: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
};

export function PrimaryButton({ title, onPress, variant = 'primary', loading, disabled, icon, style }: Props) {
  const tr = useTranslation();
  const isDisabled = disabled || loading;
  const textColor =
    variant === 'primary' || variant === 'danger'
      ? colors.onPrimary
      : variant === 'brand'
        ? colors.onBrandGreen
        : variant === 'ghost'
        ? colors.primaryDark
        : colors.secondaryText;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'ghost' && styles.ghost,
        variant === 'danger' && styles.danger,
        variant === 'brand' && styles.brand,
        pressed && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <View style={styles.row}>
          {icon ? <Ionicons name={icon} size={sizes.icon.md} color={textColor} /> : null}
          <Text style={[variant === 'ghost' ? styles.ghostText : typography.button, { color: textColor }]}>
            {tr(title)}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    marginVertical: spacing.xs,
    minHeight: sizes.button.primaryHeight,
    borderRadius: radius.button,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.secondarySurface, borderColor: colors.border },
  ghost: { backgroundColor: 'transparent', minHeight: sizes.button.ghostHeight },
  danger: { backgroundColor: colors.danger },
  brand: { backgroundColor: colors.brandGreen, minHeight: sizes.button.largeHeight },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.48 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  ghostText: { ...typography.lead },
});
