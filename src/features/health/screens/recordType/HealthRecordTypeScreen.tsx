import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { images } from '../../../../assets';
import { Card, GradientButton, HelpHeaderButton, MenuRow, ScreenContainer } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { ProfileSwitchBar } from '../../../profile';
import { useCheckinSession } from '../../hooks';

type Props = NativeStackScreenProps<AppStackParamList, 'HealthRecordType'>;

/** Ghi nhận sức khỏe / chọn loại ghi nhận (prototype HM-SCR-15, v1.3). */
export function HealthRecordTypeScreen({ navigation }: Props) {
  const { start } = useCheckinSession();
  return (
    <ScreenContainer tab="Health" title="Ghi nhận sức khỏe" onBack={() => navigation.goBack()} headerRight={<HelpHeaderButton />}>
      <ProfileSwitchBar />

      <Card style={styles.aiCard}>
        <View style={styles.hero}>
          <Image source={images.mascot} style={styles.mascot} resizeMode="contain" />
          <View style={styles.heroText}>
            <Text style={styles.title}>AI hỏi thăm sức khỏe</Text>
            <Text style={styles.sub}>Trả lời vài câu ngắn để ghi lại cảm nhận và sinh hoạt hôm nay.</Text>
          </View>
        </View>
        <GradientButton
          title="Bắt đầu hỏi đáp"
          onPress={() => {
            start();
            navigation.navigate('HealthCheckin');
          }}
        />
      </Card>

      <Card style={styles.list}>
        <MenuRow icon="add" title="Nhập số đo đã có" subtitle="Giá trị, đơn vị và nguồn rõ ràng" onPress={() => navigation.navigate('HealthMeasure')} isLast />
      </Card>

      <Text style={styles.note}>Câu hỏi mẫu có nhánh theo câu trả lời. Bạn có thể bỏ qua từng câu.</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  aiCard: { gap: spacing.md },
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.smMd },
  mascot: { width: 82, height: 86 },
  heroText: { flex: 1 },
  title: { ...typography.heading, fontSize: 20, lineHeight: 26, color: colors.textPrimary },
  sub: { ...typography.body, color: colors.textSecondary, marginTop: spacing.xs },
  list: { padding: 0, overflow: 'hidden' },
  note: { ...typography.body, color: colors.textSecondary, marginTop: spacing.xs },
});
