import { useTranslation } from '../i18n/language';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { colors, sizes } from '../theme';

/** Vòng loading của màn Splash (Figma): vòng xanh lá nhạt có cung xanh dương xoay tròn. */
export function LoadingRing({ size = sizes.loadingRing }: { size?: number }) {
  const tr = useTranslation();
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <Animated.View
      accessibilityRole="progressbar"
      accessibilityLabel={tr('Đang tải')}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: Math.round(size * 0.1),
        borderColor: colors.ringTrack,
        borderRightColor: colors.ringArc,
        borderBottomColor: colors.ringArc,
        transform: [{ rotate }],
      }}
    />
  );
}
