import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { ApiError, createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { bookingService } from '../../services/bookingService';
import { formatBookingDate, formatVnd } from '../../utils/bookingMeta';
import { toBookingErrorMessage } from '../../utils/bookingErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'BookingChangeReview'>;

/** Xem lại thay đổi (prototype HM-SCR-52 · Change): lịch cũ → lịch mới. */
export function BookingChangeReviewScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { bookingId, date, slot, reason } = route.params;
  const loader = useCallback(async () => {
    const [booking, policy] = await Promise.all([bookingService.getBooking(bookingId), bookingService.getPolicy(bookingId)]);
    return { booking, policy };
  }, [bookingId]);
  const { status, data, error, reload } = useFocusResource(loader, { mapError: (e) => toBookingErrorMessage(e) });
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [needsPick, setNeedsPick] = useState(false);
  const keyRef = useRef<{ sig: string; key: string } | null>(null);
  const b = data?.booking;
  const p = data?.policy;

  const onConfirm = async () => {
    if (!b || !p || busy) return;
    // Cùng lịch cũ, cùng phiên bản, cùng lịch mới → cùng khóa: gửi lại sau lỗi mạng không đổi lịch hai lần.
    const sig = [bookingId, b.version, date, slot, reason].join('|');
    if (!keyRef.current || keyRef.current.sig !== sig) keyRef.current = { sig, key: createIdempotencyKey() };
    setBusy(true);
    setActionError(null);
    setNeedsPick(false);
    try {
      await bookingService.reschedule(bookingId, { date, slot, reason, confirmed_patient: true, expected_version: b.version }, keyRef.current.key);
      navigation.popTo('BookingDetail', { bookingId });
    } catch (e) {
      setActionError(toBookingErrorMessage(e, true));
      if (e instanceof ApiError && !e.isClientError) {
        keyRef.current = null; // lỗi đã rõ: lần sau là ý định mới
        setNeedsPick(e.code === 'SLOT_UNAVAILABLE' || e.code === 'SLOT_IN_PAST');
        if (e.code === 'VERSION_CONFLICT' || e.code === 'CHANGE_WINDOW_CLOSED') void reload();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer tab="Today" title="Xem lại thay đổi" onBack={() => navigation.goBack()}>
      {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {b && p ? (
        <Card>
          <Text style={styles.heading}>{tr('Lịch cũ → Lịch mới')}</Text>
          <SummaryList
            rows={[
              ['Lịch cũ', `${formatBookingDate(b.date)} · ${b.slot}`],
              ['Lịch mới', `${formatBookingDate(date)} · ${slot}`],
              ['Chênh lệch phí', formatVnd(p.change_fee_vnd)],
              ['Trạng thái', 'Chưa thay đổi lịch hiện hành'],
            ]}
          />
          <NoteText>{tr('Lịch cũ chỉ được thay khi lịch mới được chấp nhận. Nếu khung giờ vừa có người khác đặt, lịch hiện tại vẫn được giữ.')}</NoteText>
          <AuthErrorState message={actionError} />
          {p.can_change ? <GradientButton title={busy ? 'Đang đổi lịch...' : 'Xác nhận đổi lịch'} onPress={() => void onConfirm()} /> : <NoteText>{tr('Lịch này không còn đổi được. Lịch hiện tại được giữ nguyên.')}</NoteText>}
          {needsPick ? <PrimaryButton title="Chọn lại khung giờ" variant="secondary" onPress={() => navigation.goBack()} /> : null}
          <PrimaryButton title="Giữ lịch hiện tại" variant="ghost" onPress={() => navigation.popTo('BookingDetail', { bookingId })} />
        </Card>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
