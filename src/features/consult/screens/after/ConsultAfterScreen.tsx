import React, { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { DoctorSimulator } from '../../components';
import { consultService } from '../../services/consultService';
import { toConsultErrorMessage } from '../../utils/consultErrors';
import { AFTER_NOTE, sessionRows } from '../../utils/consultMeta';

type Props = NativeStackScreenProps<AppStackParamList, 'ConsultAfter'>;

/**
 * Sau buổi tư vấn (prototype HM-SCR-62). Kết nối, xác nhận dịch vụ và tài liệu là ba lớp riêng:
 * kết thúc cuộc gọi chưa tự xác nhận dịch vụ, và tài liệu chỉ có khi bác sĩ công bố.
 */
export function ConsultAfterScreen({ navigation, route }: Props) {
  const { bookingId } = route.params;
  const loader = useCallback(async () => {
    const [session, document] = await Promise.all([consultService.getSession(bookingId), consultService.getDocument(bookingId)]);
    return { session, document };
  }, [bookingId]);
  const { status, data, error, reload } = useFocusResource(loader, { mapError: (e) => toConsultErrorMessage(e) });

  return (
    <ScreenContainer tab="Today" title="Sau buổi tư vấn" onBack={() => navigation.navigate('BookingDetail', { bookingId })}>
      {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{error}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {data ? (
        <>
          <Card>
            <Text style={styles.heading}>Kết quả phiên</Text>
            <SummaryList rows={sessionRows(data.session, data.document)} />
            <GradientButton title="Xem tài liệu của bác sĩ" onPress={() => navigation.navigate('ConsultDocument', { bookingId })} />
            <PrimaryButton title="Gửi phản ánh về buổi tư vấn" variant="secondary" onPress={() => navigation.navigate('SupportCreate', { reference: bookingId, category: 'TECHNICAL' })} />
          </Card>
          <Card>
            <Text style={styles.heading}>Tiếp tục theo dõi</Text>
            <NoteText>{AFTER_NOTE}</NoteText>
            <DoctorSimulator bookingId={bookingId} serviceConfirmed={data.session.service_confirmed} published={data.document.status === 'PUBLISHED'} onChanged={() => void reload()} />
            <PrimaryButton title="Về Hôm nay" variant="ghost" onPress={() => navigation.navigate('MainTabs', { screen: 'Today' })} />
          </Card>
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
