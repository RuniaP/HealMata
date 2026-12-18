import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ConfirmDialog, GradientButton, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { bookingService } from '../../services/bookingService';
import { formatVnd } from '../../utils/bookingMeta';
import { toBookingErrorMessage } from '../../utils/bookingErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'BookingResult'>;

/** Kết quả đặt lịch (prototype HM-SCR-54): đã xác nhận, hoặc đã nhận tiền nhưng chưa tạo được lịch (kiểm tra lại hoặc yêu cầu hoàn). */
export function BookingResultScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { bookingId, paymentRef } = route.params;
  const loader = useCallback(() => bookingService.getBooking(bookingId), [bookingId]);
  const { status, data: b, error, reload } = useFocusResource(loader, { mapError: (e) => toBookingErrorMessage(e) });
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const refundKey = useRef(createIdempotencyKey());

  const onCheck = async () => {
    setBusy(true);
    setActionError(null);
    try {
      await bookingService.checkBooking(bookingId);
      await reload();
    } catch (e) {
      setActionError(toBookingErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const onRefund = async () => {
    setBusy(true);
    setActionError(null);
    try {
      await bookingService.requestRefund(bookingId, refundKey.current);
      setAsking(false);
      navigation.replace('BookingRefund', { bookingId }); // prototype: yêu cầu hoàn xong đi tới Theo dõi hoàn tiền
    } catch (e) {
      setAsking(false);
      setActionError(toBookingErrorMessage(e, true));
    } finally {
      setBusy(false);
    }
  };

  const heading = !b ? '' : b.status === 'CONFIRMED' ? 'Đã xác nhận lịch tư vấn' : b.status === 'CANCELLED' ? 'Lịch không được tạo' : 'Đã nhận thanh toán, chưa xác nhận lịch';
  return (
    <ScreenContainer tab="Today" title="Kết quả đặt lịch" onBack={() => navigation.navigate('BookingList')}>
      {status === 'loading' && !b ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !b ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {b ? (
        <Card>
          <Text style={styles.heading}>{tr(heading)}</Text>
          <StatusPill label={b.status === 'CONFIRMED' ? 'Đã xác nhận' : b.status === 'CANCELLED' ? 'Đã hủy' : 'Chưa xác nhận'} tone={b.status === 'CONFIRMED' ? 'success' : 'warn'} />
          <SummaryList rows={[['Giao dịch', paymentRef ?? b.payment_ref ?? '—'], ['Lịch tư vấn', b.status === 'CONFIRMED' ? 'Đã xác nhận' : b.status === 'CANCELLED' ? 'Đã hủy' : 'Chưa xác nhận'], ['Mã lịch', b.booking_id]]} />
          {b.status === 'PENDING' ? <NoteText>{tr('Đã nhận tiền chưa có nghĩa là đã có lịch. Bạn có thể kiểm tra lại kết quả tạo lịch hoặc yêu cầu hoàn tiền.')}</NoteText> : null}
          {b.refund ? <NoteText>{tr(`Đã gửi yêu cầu hoàn ${formatVnd(b.refund.amount_vnd)} · Mã ${b.refund.reference}. Yêu cầu hoàn chưa có nghĩa là tiền đã về.`)}</NoteText> : null}
          {b.refund ? <GradientButton title="Theo dõi hoàn tiền" onPress={() => navigation.replace('BookingRefund', { bookingId })} /> : null}
          <AuthErrorState message={actionError} />
          {b.status === 'CONFIRMED' ? <GradientButton title="Xem lịch tư vấn" onPress={() => navigation.replace('BookingDetail', { bookingId })} /> : null}
          {b.status === 'PENDING' ? (
            <>
              <PrimaryButton title={busy ? 'Đang kiểm tra...' : 'Kiểm tra kết quả tạo lịch'} onPress={() => void onCheck()} />
              <PrimaryButton title="Không tạo lịch · Yêu cầu hoàn" variant="secondary" disabled={busy} onPress={() => setAsking(true)} />
            </>
          ) : null}
          <PrimaryButton title="Về lịch tư vấn" variant="ghost" onPress={() => navigation.navigate('BookingList')} />
        </Card>
      ) : null}

      <ConfirmDialog
        visible={asking}
        title="Yêu cầu hoàn tiền?"
        message={b ? `Lịch ${b.booking_id} chưa được xác nhận. Yêu cầu hoàn ${formatVnd(b.refund?.amount_vnd ?? 240000)} sẽ hủy lịch này. Kết quả hoàn tiền cần xác minh riêng.` : undefined}
        onRequestClose={() => setAsking(false)}
        actions={[
          { title: 'Gửi yêu cầu hoàn', variant: 'danger', loading: busy, onPress: onRefund },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setAsking(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
