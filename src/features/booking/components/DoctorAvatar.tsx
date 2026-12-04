import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '../../../theme';
import { doctorInitials } from '../utils/bookingMeta';

/** Ảnh đại diện bằng chữ cái đầu (hồ sơ bác sĩ là dữ liệu minh họa, không có ảnh thật). */
export function DoctorAvatar({ name, size = 56 }: { name: string; size?: number }) {
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]} accessibilityElementsHidden>
      <Text style={[styles.text, { fontSize: size / 2.6 }]}>{doctorInitials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  text: { ...typography.heading, color: colors.primary },
});
