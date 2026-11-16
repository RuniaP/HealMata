import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ConfirmDialog, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { formatDateInZone, formatTimeInZone } from '../../../../utils/dateTime';
import { AuthErrorState } from '../../../auth/components';
import { useActiveProfile, useCurrentUser } from '../../../auth';
import { medicationService } from '../../services';
import { toMedicationErrorMessage } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'DoseDetail'>;

/** Lần dùng thuốc (prototype HM-SCR-12): xem trạng thái và ghi nhận "Đã uống" (thông tin tự báo). */
export function DoseDetailScreen({ navigation, route }: Props) {
  const { occurrenceId } = route.params;
  const profile = useActiveProfile();
  const user = useCurrentUser();
  const profileId = profile?.profileId ?? null;
  const loader = useCallback(() => medicationService.getDoseOccurrence(profileId as string, occurrenceId), [profileId, occurrenceId]);
  const { status, data: occ, error, reload } = useFocusResource(loader, { enabled: !!profileId, mapError: toMedicationErrorMessage });

  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const reportedAt = useRef(new Date().toISOString());
  const key = useRef(createIdempotencyKey()); // cùng ý định "Đã uống" của lần dùng này → cùng khóa khi gửi lại

  const confirmed = occ?.status === 'CONFIRMED';
  const canConfirm = !!occ?.allowed_actions.includes('CONFIRM_TAKEN');

  const openConfirm = () => {
    reportedAt.current = new Date().toISOString();
    setActionError(null);
    setConfirming(true);
  };

  const onConfirm = async () => {
    if (!occ || !profileId || saving) return;
    setSaving(true);
    try {
      await medicationService.reportDoseEvent(
        profileId,
        occ.occurrence_id,
        { type: 'CONFIRM_TAKEN', expected_version: occ.version, reported_taken_at: reportedAt.current },
        key.current,
      );
      setConfirming(false);
      await reload();
    } catch (e) {
      setConfirming(false);
      setActionError(toMedicationErrorMessage(e, true));
    } finally {
      setSaving(false);
    }
  };

  const tz = occ?.timezone ?? profile?.timezone ?? 'Asia/Ho_Chi_Minh';

  return (
    <ScreenContainer title="Lần dùng thuốc" onBack={() => navigation.goBack()}>
      {status === 'loading' && !occ ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !occ ? (
        <Card>
          <Text style={styles.error}>{error}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {occ ? (
        <>
          <Card>
            <StatusPill label={confirmed ? 'Đã xác nhận · Tự báo' : 'Chưa xác nhận'} tone={confirmed ? 'success' : 'warn'} />
            <Text style={styles.name}>{occ.medication_name}</Text>
            <SummaryList
              rows={[
                ['Giờ theo lịch', `${formatTimeInZone(occ.scheduled_at, tz)} · ${formatDateInZone(occ.scheduled_at, tz)}`],
                ['Hướng dẫn', occ.instructions || '—'],
                ['Hồ sơ', profile?.displayName ?? ''],
                ['Người ghi', occ.current_event?.actor_name ?? user?.fullName ?? ''],
                ['Lưu dữ liệu', confirmed ? 'Đã được hệ thống nhận' : 'Chưa có ghi nhận'],
              ]}
            />
            <NoteText>Chưa xác nhận chỉ có nghĩa chưa có bản tự báo hợp lệ trong hệ thống.</NoteText>
            <AuthErrorState message={actionError} />
            {confirmed ? (
              <PrimaryButton title="Xem lịch sử / Hiệu chỉnh" variant="secondary" onPress={() => navigation.navigate('DoseHistory')} />
            ) : (
              <PrimaryButton title="Ghi nhận lần dùng" disabled={!canConfirm} onPress={openConfirm} />
            )}
          </Card>
          <PrimaryButton title="Xem lịch nguồn" variant="ghost" onPress={() => navigation.navigate('MedicationDetail', { scheduleId: occ.schedule_id })} />
        </>
      ) : null}

      <ConfirmDialog
        visible={confirming}
        title="Xem lại ghi nhận"
        onRequestClose={() => setConfirming(false)}
        message={
          occ
            ? `Hồ sơ: ${profile?.displayName ?? ''}\nThuốc: ${occ.medication_name}\nGiờ theo lịch: ${formatTimeInZone(occ.scheduled_at, tz)} hôm nay\nThời điểm tự báo: ${formatTimeInZone(reportedAt.current, tz)}\nNgười thao tác: ${user?.fullName ?? ''}\n\nĐây là thông tin tự báo. Mở hoặc bỏ lời nhắc không tạo ghi nhận.`
            : undefined
        }
        actions={[
          { title: 'Xác nhận ghi nhận', variant: 'primary', loading: saving, onPress: onConfirm },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setConfirming(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  name: { ...typography.heading, color: colors.textPrimary, marginTop: spacing.md, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
