import React from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import { images } from '../../../../assets';
import { colors, sizes, spacing } from '../../../../theme';

export function SplashScreen() {
  return (
    <View style={styles.container}>
      <Image source={images.logo} style={styles.logo} resizeMode="contain" />
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg, backgroundColor: colors.background },
  logo: { width: sizes.authLogo.width, height: sizes.authLogo.height },
});
