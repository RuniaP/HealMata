import { useTranslation } from '../../../../i18n/language';
import React, { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, MenuRow, NoteText, PrimaryButton, ScreenContainer, StatusPill } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { bookingService } from '../../services/bookingService';
import { BOOKING_STATUS_LABEL } from '../../utils/bookingMeta';
import { toBookingErrorMessage } from '../../utils/bookingErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'BookingList'>;

/** Lịch tư vấn (prototype HM-SCR-55): các lịch đã đặt của tài khoản. */
export function BookingListScreen({ navigation }: Props) {
  const tr = useTranslation();
  const loader = useCallback(() => bookingService.listBookings(), []);
  const { status, data, error, reload } = useFocusResource(loader, { mapError: (e) => toBookingErrorMessage(e) });
  const items = data?.items ?? [];

  return (
    <ScreenContainer tab="Today" title="Lịch tư vấn" onBack={() => navigation.goBack()}>
      <GradientButton title="+ Đặt lịch mới" onPress={() => navigation.navigate('DoctorSearch')} />
      {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {data && items.length === 0 ? (
        <Card>
          <NoteText>{tr('Chưa có lịch tư vấn nào.')}</NoteText>
          <PrimaryButton title="Tìm bác sĩ" variant="secondary" onPress={() => navigation.navigate('DoctorSearch')} />
        </Card>
      ) : null}
      {items.map((b) => (
        <Card key={b.booking_id} style={styles.item}>
          <MenuRow
            icon="videocam-outline"
            title={b.doctor_name}
            subtitle={`${b.patient_name} · ${b.date.slice(8, 10)}/${b.date.slice(5, 7)} · ${b.slot}`}
            trailing={<StatusPill label={BOOKING_STATUS_LABEL[b.status]} tone={b.status === 'CONFIRMED' ? 'success' : 'warn'} />}
            onPress={() => navigation.navigate('BookingDetail', { bookingId: b.booking_id })}
            isLast
          />
        </Card>
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  item: { padding: 0, overflow: 'hidden' },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
