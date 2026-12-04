import React, { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { bookingService, canSimulatePayment } from '../../services/bookingService';
import { REFUND_NOTE, REFUND_STATUS_LABEL, refundRows } from '../../utils/bookingMeta';
import { toBookingErrorMessage } from '../../utils/bookingErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'BookingRefund'>;

/**
 * Theo dõi hoàn tiền (prototype HM-SCR-58). Chỉ hiện đúng trạng thái server trả về.
 * Hủy lịch hoặc "đã xác minh hoàn tiền" chưa có nghĩa là tiền đã ghi có vào tài khoản.
 */
export function BookingRefundScreen({ navigation, route }: Props) {
  const { bookingId } = route.params;
  const loader = useCallback(() => bookingService.getBooking(bookingId), [bookingId]);
  const { status, data: b, error, reload } = useFocusResource(loader, { mapError: (e) => toBookingErrorMessage(e) });
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const onCheck = async () => {
    if (busy) return;
    setBusy(true);
    setActionError(null);
    try {
      await bookingService.checkRefund(bookingId);
      await reload();
      setChecked(true);
    } catch (e) {
      setActionError(toBookingErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const r = b?.refund ?? null;
  return (
    <ScreenContainer tab="Today" title="Theo dõi hoàn tiền" onBack={() => navigation.navigate('BookingList')}>
      {status === 'loading' && !b ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !b ? (
        <Card>
          <Text style={styles.error}>{error}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {b ? (
        <Card>
          <Text style={styles.heading}>Hoàn tiền lịch tư vấn</Text>
          <StatusPill label={r ? REFUND_STATUS_LABEL[r.status] : 'Chưa có yêu cầu'} tone={r?.status === 'VERIFIED' ? 'success' : 'warn'} />
          {r ? <SummaryList rows={refundRows(b, r)} /> : null}
          <NoteText>{REFUND_NOTE}</NoteText>
          {r && canSimulatePayment() ? <NoteText>Bản thử: mỗi lần kiểm tra, trạng thái hoàn tiền được mô phỏng tiến thêm một bước.</NoteText> : null}
          {checked && r && r.status !== 'VERIFIED' ? <NoteText>Chưa có cập nhật mới từ bên thanh toán. Hãy kiểm tra lại sau.</NoteText> : null}
          <AuthErrorState message={actionError} />
          {r && r.status !== 'VERIFIED' ? <GradientButton title={busy ? 'Đang kiểm tra...' : 'Kiểm tra cập nhật hoàn tiền'} onPress={() => void onCheck()} /> : null}
          {!r ? <GradientButton title="Xem lịch hiện hành" onPress={() => navigation.replace('BookingDetail', { bookingId })} /> : <PrimaryButton title="Xem lịch hiện hành" variant="secondary" onPress={() => navigation.navigate('BookingDetail', { bookingId })} />}
          <PrimaryButton title="Cần hỗ trợ" variant="secondary" onPress={() => navigation.navigate('SupportCreate', { reference: bookingId, category: 'PAYMENT' })} />
        </Card>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
