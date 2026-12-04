import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ConfirmDialog, GradientButton, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { ApiError, createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { bookingService } from '../../services/bookingService';
import { CANCEL_NOTE, bookingRows, formatDeadline, policyRows } from '../../utils/bookingMeta';
import { toBookingErrorMessage } from '../../utils/bookingErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'BookingManage'>;

/**
 * Điều kiện và ảnh hưởng tiền (prototype HM-SCR-57 + popup HM-POP-18 xác nhận hủy).
 * Điều kiện do server tính. Đổi giờ không làm mất lịch cũ cho đến khi lịch mới được chấp nhận.
 * Hủy lịch chỉ gửi yêu cầu hoàn; chưa có nghĩa tiền đã về.
 */
export function BookingManageScreen({ navigation, route }: Props) {
  const { bookingId } = route.params;
  const loader = useCallback(async () => {
    const [booking, policy] = await Promise.all([bookingService.getBooking(bookingId), bookingService.getPolicy(bookingId)]);
    return { booking, policy };
  }, [bookingId]);
  const { status, data, error, reload } = useFocusResource(loader, { mapError: (e) => toBookingErrorMessage(e) });
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const keyRef = useRef<{ version: number; key: string } | null>(null);

  const b = data?.booking;
  const p = data?.policy;

  const onCancel = async () => {
    if (!b || busy) return;
    // Cùng ý định (cùng phiên bản lịch) dùng lại cùng khóa: bấm lại sau lỗi mạng không tạo hai yêu cầu hoàn.
    if (!keyRef.current || keyRef.current.version !== b.version) keyRef.current = { version: b.version, key: createIdempotencyKey() };
    setBusy(true);
    setActionError(null);
    try {
      await bookingService.cancel(bookingId, { expected_version: b.version }, keyRef.current.key);
      setAsking(false);
      navigation.replace('BookingRefund', { bookingId });
    } catch (e) {
      setAsking(false);
      setActionError(toBookingErrorMessage(e, true));
      if (e instanceof ApiError && !e.isClientError) keyRef.current = null; // lỗi đã rõ: lần sau là ý định mới
      void reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer tab="Today" title="Đổi hoặc hủy lịch" onBack={() => navigation.goBack()}>
      {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{error}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {b && p ? (
        b.status === 'CANCELLED' && b.refund ? (
          <Card>
            <Text style={styles.heading}>Yêu cầu hoàn tiền đã tồn tại</Text>
            <SummaryList rows={[['Tham chiếu', b.refund.reference]]} />
            <GradientButton title="Theo dõi hoàn tiền" onPress={() => navigation.replace('BookingRefund', { bookingId })} />
          </Card>
        ) : (
          <Card>
            <Text style={styles.heading}>Điều kiện hiện tại</Text>
            <SummaryList rows={bookingRows(b)} />
            {p.can_change || p.can_cancel ? (
              <StatusPill label={`Đổi hoặc hủy được đến ${formatDeadline(p.deadline_at)}`} tone="success" />
            ) : (
              <StatusPill label={p.blocked_reason === 'NOT_CONFIRMED' ? 'Lịch chưa được xác nhận' : 'Đã quá thời hạn đổi hoặc hủy'} tone="warn" />
            )}
            <SummaryList rows={policyRows(p)} />
            {p.blocked_reason === 'WINDOW_CLOSED' ? <NoteText>Lịch này không còn đổi hoặc hủy được trong ứng dụng. Giữ nguyên lịch hiện tại.</NoteText> : null}
            {p.blocked_reason === 'NOT_CONFIRMED' ? <NoteText>Chỉ lịch đã xác nhận mới đổi hoặc hủy được. Kiểm tra kết quả tạo lịch ở chi tiết lịch.</NoteText> : null}
            <AuthErrorState message={actionError} />
            {p.can_change ? <GradientButton title="Chọn khung giờ thay thế" onPress={() => navigation.navigate('BookingChange', { bookingId })} /> : null}
            {p.can_cancel ? <PrimaryButton title="Xem lại và hủy lịch" variant="danger" onPress={() => setAsking(true)} /> : null}
            <PrimaryButton title="Giữ lịch hiện tại" variant="ghost" onPress={() => navigation.goBack()} />
          </Card>
        )
      ) : null}

      <ConfirmDialog
        visible={asking}
        title="Xác nhận hủy lịch?"
        onRequestClose={() => setAsking(false)}
        actions={[
          { title: 'Hủy lịch và gửi yêu cầu hoàn', variant: 'danger', loading: busy, onPress: () => void onCancel() },
          { title: 'Giữ lịch hiện tại', variant: 'secondary', onPress: () => setAsking(false) },
        ]}
      >
        {b ? <SummaryList rows={bookingRows(b)} /> : null}
        <NoteText>{CANCEL_NOTE}</NoteText>
      </ConfirmDialog>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
