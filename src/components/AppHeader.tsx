import { useTranslation } from '../i18n/language';
import { LanguageButton } from './LanguageButton';
import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { images } from '../assets';
import { colors, sizes, spacing } from '../theme';

type Props = { onBellPress?: () => void };

/** Thanh đầu trang chủ (prototype): logo HealMata và chuông thông báo. */
export function AppHeader({ onBellPress }: Props) {
  const tr = useTranslation();
  return (
    <View style={styles.row}>
      <Image source={images.logo} style={styles.logo} resizeMode="contain" />
      {onBellPress ? (
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Thông báo')} hitSlop={8} onPress={onBellPress} style={styles.bell}>
          <Ionicons name="notifications-outline" size={sizes.icon.lg - 4} color={colors.primaryDark} />
        </Pressable>
      ) : null}
      <LanguageButton />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  logo: { width: 132, height: 30, marginRight: 'auto', flexShrink: 1 },
  bell: { width: sizes.headerButton.size, height: sizes.headerButton.size, alignItems: 'center', justifyContent: 'center' },
});
