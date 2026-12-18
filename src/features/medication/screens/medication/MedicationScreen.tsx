import { useTranslation } from '../../../../i18n/language';
import React, { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, NoteText, GradientButton, MenuRow, PrimaryButton, ScreenContainer, SectionHeading, StatusPill } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList, MainTabParamList } from '../../../../types';
import { useActiveProfile, useSubjectAccess } from '../../../auth';
import { medicationService } from '../../services';
import { repeatLabel, scheduleTimeLabel, toScheduleErrorMessage } from '../../utils';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Medication'>,
  NativeStackScreenProps<AppStackParamList>
>;

/** Thuốc của tôi (prototype HM-SCR-10): danh sách lịch đang quản lý, tạo lịch mới, lịch sử ghi nhận. */
export function MedicationScreen({ navigation }: Props) {
  const tr = useTranslation();
  const profile = useActiveProfile();
  const access = useSubjectAccess();
  const profileId = profile?.profileId ?? null;
  const loader = useCallback(() => medicationService.listSchedules(profileId as string), [profileId]);
  const { status, data, error, reload } = useFocusResource(loader, { enabled: !!profileId, mapError: (e) => toScheduleErrorMessage(e) });
  const schedules = data?.items ?? [];

  return (
    <ScreenContainer edges={['top']} title="Thuốc của tôi">
      {access.canManageSchedule ? (
        <GradientButton title="+ Tạo lịch thuốc" onPress={() => navigation.navigate('MedicationForm', {})} />
      ) : (
        <NoteText>{tr('Bạn có quyền xem; chưa được cấp quyền nhập hộ.')}</NoteText>
      )}
      <SectionHeading title="Lịch đang quản lý" />

      {status === 'loading' && !data ? (
        <Card>
          <ActivityIndicator color={colors.primary} />
        </Card>
      ) : status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : schedules.length === 0 ? (
        <Card>
          <Text style={styles.empty}>{tr('Chưa có lịch thuốc. Bấm "Tạo lịch thuốc" để bắt đầu.')}</Text>
        </Card>
      ) : (
        schedules.map((s) => (
          <Card key={s.schedule_id} style={styles.card}>
            <View style={styles.pillWrap}>
              <StatusPill label={s.status === 'ACTIVE' ? 'Đang hiệu lực' : 'Đã dừng'} tone={s.status === 'ACTIVE' ? 'success' : 'warn'} />
            </View>
            <MenuRow
              icon="pill"
              title={s.medication_name}
              subtitle={tr(`${scheduleTimeLabel(s)} · ${repeatLabel(s.recurrence)}`)}
              onPress={() => navigation.navigate('MedicationDetail', { scheduleId: s.schedule_id })}
              isLast
            />
            {s.instructions ? <Text style={styles.instruction}>{s.instructions}</Text> : null}
          </Card>
        ))
      )}

      {access.canViewMedicine ? (
        <PrimaryButton title="Lịch sử ghi nhận của lịch đang xem" variant="secondary" onPress={() => navigation.navigate('DoseHistory')} style={styles.history} />
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, overflow: 'hidden' },
  pillWrap: { paddingTop: spacing.smMd, paddingHorizontal: spacing.md },
  instruction: { ...typography.label, color: colors.textSecondary, paddingHorizontal: spacing.md, paddingBottom: spacing.smMd },
  empty: { ...typography.body, color: colors.textSecondary },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
  history: { marginTop: spacing.sm },
});
