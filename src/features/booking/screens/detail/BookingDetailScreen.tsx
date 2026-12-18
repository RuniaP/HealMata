import { useTranslation } from '../../../../i18n/language';
import React, { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, MenuRow, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { consultService } from '../../../consult/services/consultService';
import { bookingService } from '../../services/bookingService';
import { BOOKING_STATUS_LABEL, REFUND_STATUS_LABEL, bookingRows, formatVnd } from '../../utils/bookingMeta';
import { toBookingErrorMessage } from '../../utils/bookingErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'BookingDetail'>;

/** Chi tiết lịch tư vấn (prototype HM-SCR-56). */
export function BookingDetailScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { bookingId } = route.params;
  // Tài liệu tư vấn chỉ để hiện trạng thái ở danh sách bên dưới; lỗi tải tài liệu không chặn chi tiết lịch.
  const loader = useCallback(async () => {
    const [booking, document] = await Promise.all([bookingService.getBooking(bookingId), consultService.getDocument(bookingId).catch(() => null)]);
    return { booking, document };
  }, [bookingId]);
  const { status, data, error, reload } = useFocusResource(loader, { mapError: (e) => toBookingErrorMessage(e) });
  const b = data?.booking;
  const published = data?.document?.status === 'PUBLISHED';

  return (
    <ScreenContainer tab="Today" title="Chi tiết lịch tư vấn" onBack={() => navigation.goBack()}>
      {status === 'loading' && !b ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !b ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {b ? (
        <>
          <Card>
            <Text style={styles.heading}>{tr('Lịch tư vấn')}</Text>
            <StatusPill label={BOOKING_STATUS_LABEL[b.status]} tone={b.status === 'CONFIRMED' ? 'success' : 'warn'} />
            <SummaryList rows={[...bookingRows(b), ...(b.payment_ref ? [['Giao dịch', b.payment_ref] as [string, string]] : []), ...(b.refund ? [['Hoàn tiền', `${REFUND_STATUS_LABEL[b.refund.status]} · ${formatVnd(b.refund.amount_vnd)} · ${b.refund.reference}`] as [string, string]] : [])]} />
            {b.status === 'CONFIRMED' ? (
              <>
                <GradientButton title="Chuẩn bị buổi tư vấn" onPress={() => navigation.navigate('ConsultPrepare', { bookingId })} />
                <PrimaryButton title="Đổi hoặc hủy lịch" variant="secondary" onPress={() => navigation.navigate('BookingManage', { bookingId })} />
              </>
            ) : null}
            {b.status === 'PENDING' ? <GradientButton title="Kiểm tra kết quả tạo lịch" onPress={() => navigation.navigate('BookingResult', { bookingId })} /> : null}
            {b.status === 'CANCELLED' && b.refund ? (
              <>
                <NoteText>{tr(`Giữ mã ${b.refund.reference} để đối chiếu. Hủy lịch chưa có nghĩa là tiền đã về.`)}</NoteText>
                <GradientButton title="Theo dõi hoàn tiền" onPress={() => navigation.navigate('BookingRefund', { bookingId })} />
              </>
            ) : null}
          </Card>
          <Card style={styles.list}>
            <Text style={styles.listHeading}>{tr('Tài liệu và hỗ trợ')}</Text>
            <MenuRow icon="document-text-outline" title={tr('Tài liệu sau tư vấn')} subtitle={tr(published ? `Đã công bố · v${data?.document?.version}` : 'Chưa có tài liệu công bố')} onPress={() => navigation.navigate('ConsultDocument', { bookingId })} />
            <MenuRow icon="help-buoy-outline" title={tr('Gửi phản ánh về lịch')} subtitle={tr('Không tự khẳng định lỗi hoặc kết quả')} onPress={() => navigation.navigate('SupportCreate', { reference: bookingId, category: 'TECHNICAL' })} isLast />
          </Card>
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  listHeading: { ...typography.heading, color: colors.textPrimary, padding: spacing.md, paddingBottom: spacing.sm },
  list: { padding: 0, overflow: 'hidden' },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
