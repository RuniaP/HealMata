import { useTranslation } from '../i18n/language';
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { colors, sizes } from '../theme';
import type { AppStackParamList } from '../types';

export function HelpHeaderButton() {
  const tr = useTranslation();
  const navigation = useNavigation<NavigationProp<AppStackParamList>>();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={tr('Trợ giúp')} hitSlop={8} onPress={() => navigation.navigate('Help')} style={styles.button}>
      <Ionicons name="help-circle-outline" size={sizes.icon.lg} color={colors.primaryDark} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: sizes.headerButton.size, height: sizes.headerButton.size, alignItems: 'center', justifyContent: 'center' },
});
