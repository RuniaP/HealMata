import { useTranslation } from '../../../../i18n/language';
import { useReminderStore } from '../../../reminders/stores/reminderStore';
import React from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { images } from '../../../../assets';
import {
  AppHeader,
  Card,
  GradientButton,
  MenuRow,
  PrimaryButton,
  ScreenContainer,
  SectionHeading,
  StatTile,
  StatusPill,
} from '../../../../components';
import { colors, sizes, spacing, typography } from '../../../../theme';
import type { AppStackParamList, MainTabParamList } from '../../../../types';
import { useActiveProfile, useCurrentUser } from '../../../auth';
import { SharedTodayScreen } from '../../../family/screens/sharedToday';
import { ProfileSwitchBar } from '../../../profile';
import { useTodaySummary } from '../../hooks';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Today'>,
  NativeStackScreenProps<AppStackParamList>
>;

/** Hôm nay: hồ sơ của mình → HM-SCR-04; hồ sơ được chia sẻ → Hôm nay của người thân (HM-SCR-16). */
export function TodayScreen(props: Props) {
  const profile = useActiveProfile();
  return profile?.access ? <SharedTodayScreen /> : <OwnTodayScreen {...props} />;
}

/** Hôm nay (prototype HM-SCR-04): lời chào, lịch thuốc hôm nay, theo dõi, cùng chăm sóc. */
function OwnTodayScreen({ navigation }: Props) {
  const tr = useTranslation();
  const reminderOn = useReminderStore((s) => s.status?.enabled ?? false);
  const user = useCurrentUser();
  const { status, data, error, refresh } = useTodaySummary();
  const today = data ?? { doses: [], healthRecordCount: 0, remindersEnabled: false };
  const goMedication = () => navigation.navigate('Medication');

  return (
    <ScreenContainer profileBar={false} edges={['top']}>
      <AppHeader onBellPress={() => navigation.navigate('Notification')} />
      <ProfileSwitchBar />
      <Card style={styles.hero}>
        <View style={styles.heroTop}>
          <Image source={images.mascot} style={styles.mascot} resizeMode="contain" />
          <View style={styles.heroText}>
            <Text style={styles.greeting}>{user?.fullName ? `${tr('Chào')} ${user.fullName}!` : tr('Chào bạn!')}</Text>
            <Text style={styles.greeting}>{tr('Hôm nay bạn thế nào?')}</Text>
            <Text style={styles.heroSub}>{tr('Một chút quan tâm, mỗi ngày.')}</Text>
          </View>
        </View>
        <GradientButton title="Ghi nhận sức khỏe" onPress={() => navigation.navigate('HealthRecordType')} />
      </Card>

      <SectionHeading title="Lịch hôm nay" actionLabel="Xem tất cả" onActionPress={goMedication} />
      {status === 'loading' && !data ? (
        <Card>
          <ActivityIndicator color={colors.primary} />
        </Card>
      ) : status === 'error' ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void refresh()} />
        </Card>
      ) : today.doses.length > 0 ? (
        today.doses.map((dose) => (
          <Card key={dose.id} style={styles.doseCard}>
            <View style={styles.pillWrap}>
              <StatusPill label={dose.confirmed ? 'Đã xác nhận' : 'Chưa xác nhận'} tone={dose.confirmed ? 'success' : 'warn'} />
            </View>
            <MenuRow
              icon="pill"
              title={dose.name}
              subtitle={`${dose.time} · ${dose.instruction}`}
              onPress={() => navigation.navigate('DoseDetail', { occurrenceId: dose.id })}
              isLast
            />
          </Card>
        ))
      ) : (
        <Card>
          <Text style={styles.empty}>{tr('Không có lần dùng trong ngày này')}</Text>
          <PrimaryButton title="Xem lịch nguồn" variant="ghost" onPress={goMedication} />
        </Card>
      )}

      <SectionHeading title="Theo dõi của bạn" />
      <View style={styles.stats}>
        <StatTile value={today.healthRecordCount} label="Ghi nhận sức khỏe" onPress={() => navigation.navigate('Health')} />
        <StatTile icon="stats-chart-outline" label="Biểu đồ & báo cáo" onPress={() => navigation.navigate('ReportAnalysis')} />
        <StatTile
          icon="notifications-outline"
          label={today.remindersEnabled || reminderOn ? 'Nhắc đã bật' : 'Cài đặt lời nhắc'}
          onPress={() => navigation.navigate('Notification')}
        />
      </View>

      <SectionHeading title="Cùng chăm sóc" />
      <Card style={styles.list}>
        <MenuRow icon="people-outline" title={tr('Gia đình và kết nối')} subtitle={tr('Chia sẻ trong phạm vi bạn chọn')} onPress={() => navigation.navigate('Family')} />
        <MenuRow icon="checkmark-circle-outline" title={tr('Việc chăm sóc')} subtitle={tr('Nhận việc và bàn giao rõ ràng')} onPress={() => navigation.navigate('CareWorkList')} />
        <MenuRow icon="videocam-outline" title={tr('Tư vấn cùng bác sĩ')} subtitle={tr('Chọn người và khung giờ phù hợp')} onPress={() => navigation.navigate('DoctorSearch')} isLast />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.md, backgroundColor: colors.mint, borderColor: colors.mint },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.smMd },
  mascot: { width: sizes.mascot.small.width, height: sizes.mascot.small.height },
  heroText: { flex: 1 },
  greeting: { ...typography.heading, color: colors.textPrimary },
  heroSub: { ...typography.lead, color: colors.textSecondary, marginTop: spacing.xs },
  doseCard: { padding: 0, overflow: 'hidden' },
  pillWrap: { paddingTop: spacing.smMd, paddingHorizontal: spacing.md },
  empty: { ...typography.body, color: colors.textSecondary },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
  stats: { flexDirection: 'row', gap: spacing.sm + 2, marginBottom: spacing.xs },
  list: { padding: 0, overflow: 'hidden' },
});
