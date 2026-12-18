import { useTranslation } from '../../../../i18n/language';
import { useReminderStore } from '../../../reminders/stores/reminderStore';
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
import { useActiveProfile, useSubjectAccess } from '../../../auth';
import { medicationService } from '../../services';
import { isStaleScheduleError, repeatLabel, scheduleTimeLabel, toScheduleErrorMessage } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'MedicationDetail'>;

/** Chi tiết lịch thuốc (prototype HM-SCR-28): sửa, dừng lịch, xem lần dùng hôm nay, lịch sử. */
export function MedicationDetailScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { scheduleId } = route.params;
  const activeProfile = useActiveProfile();
  const access = useSubjectAccess();
  const profileId = activeProfile?.profileId ?? null;
  const profileName = activeProfile?.displayName ?? '';
  const loader = useCallback(() => medicationService.getSchedule(profileId as string, scheduleId), [profileId, scheduleId]);
  const { status, data: s, error, reload } = useFocusResource(loader, { enabled: !!profileId, mapError: (e) => toScheduleErrorMessage(e) });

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
      void useReminderStore.getState().refreshIfEnabled(); // lịch đã dừng → hủy lời nhắc của lịch này
      await reload();
    } catch (e) {
      setConfirmStop(false);
      setActionError(toScheduleErrorMessage(e, true));
      if (isStaleScheduleError(e)) void reload(); // đã đổi hoặc đã dừng ở nơi khác: tải lại bản mới nhất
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
      else setActionError('Không có lần dùng trong ngày này. Xem lịch nguồn để kiểm tra ngày bắt đầu, ngày kết thúc và các thứ đã chọn.');
    } catch (e) {
      setActionError(toScheduleErrorMessage(e));
    }
  };

  const active = s?.status === 'ACTIVE';

  return (
    <ScreenContainer tab="Medication" title="Chi tiết lịch thuốc" onBack={() => navigation.goBack()}>
      {status === 'loading' && !s ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !s ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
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
            {access.canManageSchedule ? (
              <>
                {/* Backend: lịch đã dừng không sửa hoặc dừng tiếp được (409 RESOURCE_STATE_CONFLICT). */}
                <PrimaryButton title="Sửa lịch" variant="secondary" disabled={!active} onPress={() => navigation.navigate('MedicationForm', { scheduleId: s.schedule_id })} />
                {!active ? <NoteText>{tr('Lịch đã dừng nên không sửa được. Hãy tạo lịch mới nếu cần.')}</NoteText> : null}
                <PrimaryButton title="Dừng lịch trong app" variant="ghost" disabled={!active} onPress={() => setConfirmStop(true)} />
              </>
            ) : (
              <NoteText>{tr('Bạn có quyền xem; chưa được cấp quyền nhập hộ.')}</NoteText>
            )}
          </Card>
          {access.canViewMedicine ? (
            <>
              <GradientButton title="Xem lần dùng hôm nay" onPress={openToday} />
              <PrimaryButton title="Lịch sử ghi nhận" variant="ghost" onPress={() => navigation.navigate('DoseHistory', { scheduleId: s.schedule_id })} />
            </>
          ) : null}
        </>
      ) : null}

      <ConfirmDialog
        visible={confirmStop}
        title="Dừng lịch trong app?"
        onRequestClose={() => setConfirmStop(false)}
        message={`Thuốc: ${s?.medication_name ?? ''}\nHồ sơ: ${profileName}\nTác động: ngừng các lần dùng tương lai\n\nCác ghi nhận trước đây vẫn được giữ. Đây là thao tác quản lý lịch trong app.`}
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
