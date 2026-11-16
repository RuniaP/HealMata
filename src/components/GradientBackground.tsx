import React from 'react';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { gradients } from '../theme';

type Props = { variant: keyof typeof gradients; children?: React.ReactNode; style?: StyleProp<ViewStyle> };

/** Nền gradient dọc dùng cho Splash và Welcome. */
export function GradientBackground({ variant, children, style }: Props) {
  return (
    <LinearGradient colors={gradients[variant]} style={[styles.fill, style]}>
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
