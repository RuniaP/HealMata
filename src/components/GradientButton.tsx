import { useTranslation } from '../i18n/language';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, radius, sizes, spacing, typography } from '../theme';

type Props = { title: string; onPress: () => void };

/** Nút gradient xanh lá → xanh ngọc (nút hành động chính trên màn Hôm nay). */
export function GradientButton({ title, onPress }: Props) {
  const tr = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}
    >
      <LinearGradient colors={gradients.cta} start={{ x: 0, y: 0.4 }} end={{ x: 1, y: 0.6 }} style={styles.fill}>
        <Text style={styles.text}>{tr(title)}</Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.button, overflow: 'hidden', alignSelf: 'stretch', marginVertical: spacing.xs },
  pressed: { opacity: 0.85 },
  fill: {
    minHeight: sizes.button.primaryHeight,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  text: { ...typography.button, color: colors.onGradient },
});
