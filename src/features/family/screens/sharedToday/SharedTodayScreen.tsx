import React, { useCallback } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation, type NavigationProp } from '@react-navigation/native';
import { images } from '../../../../assets';
import { Card, GradientButton, MenuRow, NoteText, PrimaryButton, ScreenContainer, SectionHeading, StatusPill } from '../../../../components';
import { colors, sizes, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { formatDateInZone } from '../../../../utils/dateTime';
import { useActiveProfile, useCurrentUser, useSubjectAccess } from '../../../auth';
import { useTodaySummary } from '../../../home/hooks/useTodaySummary';
import { ProfileSwitchBar } from '../../../profile';
import { AccessDeniedCard } from '../../components';
import { syncSharedProfiles } from '../../services';

const NOT_SHARED = 'Nhóm dữ liệu này không được chia sẻ.';

/**
 * Hôm nay của người thân (prototype HM-SCR-16): xem dữ liệu được chia sẻ và nhập hộ trong phạm vi quyền.
 * Mở màn là tải lại quyền (grant có thể đã bị giảm hoặc thu hồi); mất quyền thì hiện "Quyền truy cập đã thay đổi".
 */
export function SharedTodayScreen() {
  const navigation = useNavigation<NavigationProp<AppStackParamList>>();
  const user = useCurrentUser();
  const profile = useActiveProfile();
  const access = useSubjectAccess();
  const { status, data, error, refresh } = useTodaySummary();

  // Làm mới quyền mỗi lần vào màn. Lỗi mạng giữ nguyên quyền đang có (không tự khóa), lỗi quyền thì danh sách grant không còn hồ sơ này.
  useFocusEffect(
    useCallback(() => {
      void syncSharedProfiles().catch(() => undefined);
    }, []),
  );

  const today = data ?? { doses: [], healthRecordCount: 0, remindersEnabled: false };
  const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';
  const actor = user?.fullName || 'bạn';

  if (!access.active) {
    return (
      <ScreenContainer edges={['top']} title="Hôm nay của người thân">
        <ProfileSwitchBar />
        <AccessDeniedCard />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top']} title={`Hôm nay của ${profile?.displayName ?? 'người thân'}`}>
      <ProfileSwitchBar />
      <Card style={styles.hero}>
        <View style={styles.heroTop}>
          <Image source={images.mascot} style={styles.mascot} resizeMode="contain" />
          <View style={styles.heroText}>
            <Text style={styles.name}>{profile?.displayName}</Text>
            <Text style={styles.sub}>Bạn đang hỗ trợ · {formatDateInZone(new Date().toISOString(), tz)}</Text>
          </View>
        </View>
      </Card>
      <NoteText>Đang xem dữ liệu được chia sẻ. Người thao tác: {actor}.</NoteText>

      <SectionHeading title="Thuốc" />
      {!access.canViewMedicine ? (
        <Card>
          <NoteText>{NOT_SHARED}</NoteText>
        </Card>
      ) : status === 'loading' && !data ? (
        <Card>
          <ActivityIndicator color={colors.primary} />
        </Card>
      ) : status === 'error' ? (
        <Card>
          <Text style={styles.error}>{error}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void refresh()} />
        </Card>
      ) : today.doses.length > 0 ? (
        today.doses.map((dose) => (
          <Card key={dose.id} style={styles.doseCard}>
            <View style={styles.pillWrap}>
              <StatusPill label={dose.confirmed ? 'Đã xác nhận · Có tác giả' : 'Chưa xác nhận'} tone={dose.confirmed ? 'success' : 'warn'} />
            </View>
            <MenuRow icon="pill" title={dose.name} subtitle={`${dose.time} · ${dose.instruction}`} onPress={() => navigation.navigate('DoseDetail', { occurrenceId: dose.id })} isLast />
          </Card>
        ))
      ) : (
        <Card>
          <NoteText>Không có lần dùng trong ngày này</NoteText>
        </Card>
      )}
      {access.canViewSchedule ? (
        <PrimaryButton title="Xem lịch thuốc" variant="ghost" onPress={() => navigation.navigate('MainTabs', { screen: 'Medication' })} />
      ) : null}

      <SectionHeading title="Sức khỏe" />
      <Card style={styles.list}>
        {access.canViewHealth ? (
          <>
            <MenuRow
              icon="heart-outline"
              title="Ghi nhận gần đây"
              subtitle={`${today.healthRecordCount} ghi nhận · Xem lịch sử và nguồn trong quyền`}
              onPress={() => navigation.navigate('MainTabs', { screen: 'Health' })}
              isLast={!access.canWriteHealth}
            />
            <View style={styles.pad}>
              {access.canWriteHealth ? (
                <GradientButton title="Nhập số đo hộ" onPress={() => navigation.navigate('HealthMeasure')} />
              ) : (
                <NoteText>Bạn có quyền xem; chưa được cấp quyền nhập hộ.</NoteText>
              )}
            </View>
          </>
        ) : (
          <View style={styles.pad}>
            <NoteText>{NOT_SHARED}</NoteText>
          </View>
        )}
      </Card>

      <Card style={styles.list}>
        <MenuRow icon="checkmark-circle-outline" title="Việc chăm sóc" subtitle="Nhận việc, bàn giao và hoàn tất" onPress={() => navigation.navigate('CareWorkList')} isLast />
      </Card>

      {access.grantId ? <GradientButton title="Xem quyền đang nhận" onPress={() => navigation.navigate('FamilyGrantDetail', { grantId: access.grantId as string })} /> : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.mint, borderColor: colors.mint },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.smMd },
  mascot: { width: sizes.mascot.small.width, height: sizes.mascot.small.height },
  heroText: { flex: 1 },
  name: { ...typography.heading, color: colors.textPrimary },
  sub: { ...typography.lead, color: colors.textSecondary },
  doseCard: { padding: 0, overflow: 'hidden' },
  pillWrap: { paddingTop: spacing.smMd, paddingHorizontal: spacing.md },
  list: { padding: 0, overflow: 'hidden' },
  pad: { padding: spacing.md },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
