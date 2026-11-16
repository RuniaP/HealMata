import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { images } from '../../../assets';
import { Card, ScreenContainer } from '../../../components';
import { colors, sizes, spacing, typography } from '../../../theme';
import { useAuthStore } from '../../auth';

/** HM-SCR-04 Hôm nay (placeholder). */
export function TodayScreen() {
  const name = useAuthStore((s) => s.currentUser?.fullName);
  return (
    <ScreenContainer edges={['top']}>
      <Card style={styles.hero}>
        <Image source={images.mascot} style={styles.mascot} resizeMode="contain" />
        <View style={styles.heroText}>
          <Text style={styles.heroTitle}>Chào {name || 'bạn'}!</Text>
          <Text style={styles.heroTitle}>Hôm nay bạn thế nào?</Text>
          <Text style={styles.heroSub}>Một chút quan tâm, mỗi ngày.</Text>
        </View>
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.smMd },
  mascot: { width: sizes.mascot.small.width, height: sizes.mascot.small.height },
  heroText: { flex: 1 },
  heroTitle: { ...typography.subtitle, color: colors.textPrimary },
  heroSub: { ...typography.label, color: colors.textSecondary, marginTop: spacing.xs },
});
