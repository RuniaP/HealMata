import React, { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, MenuRow, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { addDays, formatDateInZone, formatTimeInZone, todayDateString } from '../../../../utils/dateTime';
import { useActiveProfile, useSubjectAccess } from '../../../auth';
import { medicationService } from '../../services';
import { doseEventLabel, toMedicationErrorMessage } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'DoseHistory'>;
const RANGE_DAYS = 6;

/**
 * Lịch sử dùng thuốc (prototype HM-SCR-13): 7 ngày gần nhất, dấu vết cập nhật và nút "Hiệu chỉnh ghi nhận" (s13-edit).
 * Có scheduleId thì chỉ xem lịch sử của lịch đó. Nút hiệu chỉnh nhắm vào lần dùng đã mở (occurrenceId) hoặc lần đã xác nhận gần nhất.
 */
export function DoseHistoryScreen({ navigation, route }: Props) {
  const access = useSubjectAccess();
  const scheduleId = route.params?.scheduleId;
  const focusOccurrenceId = route.params?.occurrenceId;
  const profile = useActiveProfile();
  const profileId = profile?.profileId ?? null;
  const loader = useCallback(() => {
    const to = todayDateString();
    return medicationService.getDoseHistory(profileId as string, addDays(to, -RANGE_DAYS), to);
  }, [profileId]);
  const { status, data, error, reload } = useFocusResource(loader, { enabled: !!profileId, mapError: toMedicationErrorMessage });
  const items = (data?.items ?? []).filter((i) => !scheduleId || i.schedule_id === scheduleId);
  const amendTarget = items.find((i) => i.occurrence_id === focusOccurrenceId && i.status === 'CONFIRMED') ?? items.find((i) => i.status === 'CONFIRMED');
  const events = items
    .flatMap((i) => i.events.map((e) => ({ ...e, name: i.medication_name, tz: i.timezone })))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <ScreenContainer tab="Medication" title="Lịch sử dùng thuốc" onBack={() => navigation.goBack()}>
      {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{error}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {data ? (
        <>
          <Card style={styles.list}>
            {items.length === 0 ? (
              <View style={styles.pad}>
                <NoteText>Chưa có ghi nhận hợp lệ trong 7 ngày gần đây.</NoteText>
              </View>
            ) : (
              items.map((i, idx) => (
                <MenuRow
                  key={i.occurrence_id}
                  icon={i.status === 'CONFIRMED' ? 'checkmark-circle-outline' : 'time-outline'}
                  title={i.medication_name}
                  subtitle={`${formatDateInZone(i.scheduled_at, i.timezone)} ${formatTimeInZone(i.scheduled_at, i.timezone)} · ${
                    i.status === 'CONFIRMED' ? 'Đã xác nhận · Tự báo' : 'Chưa xác nhận'
                  }`}
                  onPress={() => navigation.navigate('DoseDetail', { occurrenceId: i.occurrence_id })}
                  isLast={idx === items.length - 1}
                />
              ))
            )}
          </Card>

          <Text style={styles.heading}>Dấu vết cập nhật</Text>
          <Card>
            {events.length === 0 ? (
              <NoteText>Chưa có sự kiện.</NoteText>
            ) : (
              events.map((e) => (
                <View key={e.event_id} style={styles.event}>
                  <Text style={styles.eventTitle}>
                    {doseEventLabel(e)} · {e.name} · {formatTimeInZone(e.created_at, e.tz)}
                  </Text>
                  <Text style={styles.eventSub}>
                    {e.actor_name} · phiên bản {e.version}
                  </Text>
                </View>
              ))
            )}
          </Card>
          {amendTarget && access.canAmendDose ? (
            <GradientButton
              title="Hiệu chỉnh ghi nhận"
              onPress={() => navigation.navigate('DoseAmend', { occurrenceId: amendTarget.occurrence_id })}
            />
          ) : null}
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { padding: 0, overflow: 'hidden' },
  pad: { padding: spacing.md },
  heading: { ...typography.title, color: colors.textPrimary, marginTop: spacing.sm, marginBottom: spacing.smMd },
  event: { paddingVertical: spacing.sm },
  eventTitle: { ...typography.label, color: colors.textPrimary },
  eventSub: { ...typography.helper, color: colors.textSecondary },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
