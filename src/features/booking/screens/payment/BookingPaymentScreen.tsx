import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { bookingService, canSimulatePayment } from '../../services/bookingService';
import type { SimulatedPayResult } from '../../types';
import { quoteRows } from '../../utils/bookingMeta';
import { toBookingErrorMessage } from '../../utils/bookingErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'BookingPayment'>;

/**
 * Thanh toán (prototype HM-SCR-53). Cổng thanh toán được mô phỏng: không có tiền thật.
 * Đã nhận tiền chưa có nghĩa là đã có lịch; lịch chỉ được xác nhận khi server tạo xong.
 */
export function BookingPaymentScreen({ navigation, route }: Props) {
  const { holdId } = route.params;
  const loader = useCallback(() => bookingService.getHold(holdId), [holdId]);
  const { status, data: hold, error, reload } = useFocusResource(loader, { mapError: (e) => toBookingErrorMessage(e) });
  const [paying, setPaying] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const key = useRef(createIdempotencyKey()); // một giữ chỗ thanh toán một lần: bấm lại hoặc gửi lại không trả tiền hai lần
  const simulate = canSimulatePayment();

  const pay = async (result: SimulatedPayResult) => {
    if (paying) return;
    setPaying(true);
    setActionError(null);
    try {
      const r = await bookingService.pay(holdId, { simulated_result: result }, key.current);
      navigation.replace('BookingResult', { bookingId: r.booking.booking_id, paymentRef: r.payment_ref });
    } catch (e) {
      setActionError(toBookingErrorMessage(e, true));
      setPaying(false);
    }
  };

  return (
    <ScreenContainer tab="Today" title="Thanh toán" onBack={() => navigation.goBack()}>
      {status === 'loading' && !hold ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !hold ? (
        <Card>
          <Text style={styles.error}>{error}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {hold ? (
        <Card>
          <Text style={styles.heading}>Thanh toán mô phỏng</Text>
          <StatusPill label="Chờ thanh toán" tone="warn" />
          <SummaryList rows={quoteRows(hold.quote)} />
          <NoteText>{simulate ? 'Cổng thanh toán được mô phỏng. Không có giao dịch tiền thật.' : 'Chưa kết nối cổng thanh toán nên chưa thanh toán được trong bản này.'}</NoteText>
          <AuthErrorState message={actionError} />
          {simulate ? (
            <>
              <GradientButton title={paying ? 'Đang xử lý...' : 'Thanh toán thành công'} onPress={() => void pay('confirmed')} />
              <PrimaryButton title="Đã trả, chưa tạo được lịch" variant="secondary" disabled={paying} onPress={() => void pay('pending')} />
            </>
          ) : null}
          <PrimaryButton title="Quay lại kiểm tra đơn" variant="ghost" onPress={() => navigation.goBack()} />
        </Card>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
