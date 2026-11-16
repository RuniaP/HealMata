import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ConfirmDialog, GradientButton, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { todayDateString } from '../../../../utils/dateTime';
import { AuthErrorState } from '../../../auth/components';
import { useActiveProfile } from '../../../auth';
import { medicationService } from '../../services';
import { repeatLabel, scheduleTimeLabel, toMedicationErrorMessage } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'MedicationDetail'>;

/** Chi tiết lịch thuốc (prototype HM-SCR-28): sửa, dừng lịch, xem lần dùng hôm nay, lịch sử. */
export function MedicationDetailScreen({ navigation, route }: Props) {
  const { scheduleId } = route.params;
  const profileId = useActiveProfile()?.profileId ?? null;
  const loader = useCallback(() => medicationService.getSchedule(profileId as string, scheduleId), [profileId, scheduleId]);
  const { status, data: s, error, reload } = useFocusResource(loader, { enabled: !!profileId, mapError: toMedicationErrorMessage });

  const [confirmStop, setConfirmStop] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const stopKey = useRef(createIdempotencyKey());

  const onStop = async () => {
    if (!s || !profileId || stopping) return;
    setStopping(true);
    setActionError(null);
    try {
      await medicationService.stopSchedule(profileId, s.schedule_id, { expected_version: s.version }, stopKey.current);
      stopKey.current = createIdempotencyKey(); // ý định mới cho lần dừng sau (sau khi sửa lại lịch)
      setConfirmStop(false);
      await reload();
    } catch (e) {
      setConfirmStop(false);
      setActionError(toMedicationErrorMessage(e, true));
    } finally {
      setStopping(false);
    }
  };

  const openToday = async () => {
    if (!s || !profileId) return;
    setActionError(null);
    try {
      const today = todayDateString();
      const history = await medicationService.getDoseHistory(profileId, today, today);
      const occ = history.items.find((i) => i.schedule_id === s.schedule_id);
      if (occ) navigation.navigate('DoseDetail', { occurrenceId: occ.occurrence_id });
      else setActionError('Hôm nay lịch này không có lần dùng nào.');
    } catch (e) {
      setActionError(toMedicationErrorMessage(e));
    }
  };

  const active = s?.status === 'ACTIVE';

  return (
    <ScreenContainer title="Chi tiết lịch thuốc" onBack={() => navigation.goBack()}>
      {status === 'loading' && !s ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !s ? (
        <Card>
          <Text style={styles.error}>{error}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {s ? (
        <>
          <Card>
            <Text style={styles.name}>{s.medication_name}</Text>
            <StatusPill label={active ? 'Đang hiệu lực' : 'Đã dừng'} tone={active ? 'success' : 'warn'} />
            <SummaryList
              rows={[
                ['Hướng dẫn', s.instructions || '—'],
                ['Giờ', scheduleTimeLabel(s)],
                ['Lặp', repeatLabel(s.recurrence)],
                ['Bắt đầu', s.recurrence.start_date],
                ['Phiên bản', `v${s.version}`],
              ]}
            />
            <AuthErrorState message={actionError} />
            <PrimaryButton title="Sửa lịch" variant="secondary" onPress={() => navigation.navigate('MedicationForm', { scheduleId: s.schedule_id })} />
            <PrimaryButton title="Dừng lịch trong app" variant="ghost" disabled={!active} onPress={() => setConfirmStop(true)} />
          </Card>
          <GradientButton title="Xem lần dùng hôm nay" onPress={openToday} />
          <PrimaryButton title="Lịch sử ghi nhận" variant="ghost" onPress={() => navigation.navigate('DoseHistory')} />
        </>
      ) : null}

      <ConfirmDialog
        visible={confirmStop}
        title="Dừng lịch trong app?"
        onRequestClose={() => setConfirmStop(false)}
        message={`Thuốc: ${s?.medication_name ?? ''}. Tác động: ngừng các lần dùng tương lai. Các ghi nhận trước đây vẫn được giữ. Đây là thao tác quản lý lịch trong app.`}
        actions={[
          { title: 'Xác nhận dừng', variant: 'danger', loading: stopping, onPress: onStop },
          { title: 'Giữ lịch hiện tại', variant: 'secondary', onPress: () => setConfirmStop(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  name: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
