import { LanguageButton } from '../../../../components/LanguageButton';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { images } from '../../../../assets';
import { GradientBackground, LoadingRing } from '../../../../components';
import { colors, fontFamilies, sizes, spacing } from '../../../../theme';

/** Splash (Figma "Splash screen 1"): logo HealMata ở giữa, vòng loading phía dưới. */
export function SplashScreen() {
  const insets = useSafeAreaInsets();
  return (
    <GradientBackground variant="splash">
      <View style={styles.logoArea}>
        <Image source={images.logoMark} style={styles.mark} resizeMode="contain" />
        <Text style={styles.wordmark}>HealMata</Text>
      </View>
      <View style={{ position: 'absolute', right: spacing.md, top: insets.top + spacing.sm }}><LanguageButton /></View>
      <View style={styles.loadingArea}>
        <LoadingRing />
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  logoArea: { flex: 3, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: spacing.lg },
  mark: { width: sizes.logoMark.width, height: sizes.logoMark.height },
  wordmark: {
    fontFamily: fontFamilies.bold,
    fontSize: 40,
    lineHeight: 52,
    color: colors.wordmark,
    marginTop: spacing.md,
  },
  loadingArea: { flex: 2, alignItems: 'center', justifyContent: 'center' },
});
