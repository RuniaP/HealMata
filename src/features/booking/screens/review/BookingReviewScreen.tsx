import { useTranslation } from '../../../../i18n/language';
import React, { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useNow } from '../../hooks';
import { bookingService } from '../../services/bookingService';
import { POLICY_NOTE, holdRemaining, quoteRows } from '../../utils/bookingMeta';
import { toBookingErrorMessage } from '../../utils/bookingErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'BookingReview'>;

/** Xem lại báo giá (prototype HM-SCR-52): phí, múi giờ, chính sách và thời gian giữ chỗ còn lại. */
export function BookingReviewScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { holdId } = route.params;
  const loader = useCallback(() => bookingService.getHold(holdId), [holdId]);
  const { status, data: hold, error, reload } = useFocusResource(loader, { mapError: (e) => toBookingErrorMessage(e) });
  const live = !!hold && hold.status === 'HELD';
  const now = useNow(live);
  const remaining = hold && hold.status === 'HELD' ? holdRemaining(hold.expires_at, now) : null;
  const expired = !!hold && (hold.status === 'EXPIRED' || (hold.status === 'HELD' && remaining === null));

  return (
    <ScreenContainer tab="Today" title="Xem lại báo giá" onBack={() => navigation.goBack()}>
      {status === 'loading' && !hold ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !hold ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {hold ? (
        <Card>
          <Text style={styles.heading}>{tr('Báo giá của bạn')}</Text>
          {hold.status === 'CONVERTED' ? <StatusPill label="Đã thanh toán" tone="success" /> : expired ? <StatusPill label="Giữ chỗ đã hết hạn" tone="warn" /> : <StatusPill label={`Giữ chỗ còn ${remaining}`} tone="success" />}
          <SummaryList rows={quoteRows(hold.quote)} />
          <NoteText>{tr(POLICY_NOTE)}</NoteText>
          {expired ? <Text style={styles.error}>{tr('Giữ chỗ đã hết hạn. Vui lòng chọn lại giờ.')}</Text> : null}
          {hold.status === 'HELD' && !expired ? <GradientButton title="Tiếp tục thanh toán" onPress={() => navigation.navigate('BookingPayment', { holdId })} /> : null}
          <PrimaryButton title="Chọn lại khung giờ" variant={expired ? 'primary' : 'secondary'} onPress={() => navigation.navigate('BookingSlot', { doctorId: hold.doctor_id })} />
        </Card>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginVertical: spacing.smMd },
});
