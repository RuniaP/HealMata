import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { colors, sizes } from '../theme';
import type { AppStackParamList } from '../types';

/** Nút trợ giúp (?) ở góc phải thanh tiêu đề, mở màn Trợ giúp. */
export function HelpHeaderButton() {
  const navigation = useNavigation<NavigationProp<AppStackParamList>>();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Trợ giúp" hitSlop={8} onPress={() => navigation.navigate('Help')} style={styles.button}>
      <Ionicons name="help-circle-outline" size={sizes.icon.lg} color={colors.primaryDark} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: sizes.headerButton.size, height: sizes.headerButton.size, alignItems: 'center', justifyContent: 'center' },
});
