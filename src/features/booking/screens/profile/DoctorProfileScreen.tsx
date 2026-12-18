import { useTranslation } from '../../../../i18n/language';
import React, { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { DoctorAvatar } from '../../components';
import { bookingService } from '../../services/bookingService';
import { ABOUT_DOCTOR_NOTE, BEFORE_BOOKING_NOTE, formatVnd } from '../../utils/bookingMeta';
import { toBookingErrorMessage } from '../../utils/bookingErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'DoctorProfile'>;

/** Hồ sơ bác sĩ (prototype HM-SCR-50): chuyên khoa, hình thức tư vấn, phí. */
export function DoctorProfileScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { doctorId } = route.params;
  const loader = useCallback(() => bookingService.getDoctor(doctorId), [doctorId]);
  const { status, data: d, error, reload } = useFocusResource(loader, { mapError: (e) => toBookingErrorMessage(e) });

  return (
    <ScreenContainer tab="Today" title="Hồ sơ bác sĩ" onBack={() => navigation.goBack()}>
      {status === 'loading' && !d ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !d ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {d ? (
        <>
          <Card>
            <View style={styles.head}>
              <DoctorAvatar name={d.name} />
              <View style={styles.headText}>
                <Text style={styles.heading}>{d.name}</Text>
                <Text style={styles.sub}>{tr(`${d.specialty} · ${d.experience}`)}</Text>
              </View>
            </View>
            <NoteText>{tr(ABOUT_DOCTOR_NOTE)}</NoteText>
            <SummaryList rows={[['Hình thức', 'Tư vấn video · 30 phút'], ['Ngôn ngữ', 'Tiếng Việt'], ['Phí', formatVnd(d.price_vnd)], ['Đánh giá', `${d.rating} · dữ liệu minh họa`]]} />
          </Card>
          <Card>
            <Text style={styles.heading}>{tr('Trước khi đặt lịch')}</Text>
            <NoteText>{tr(BEFORE_BOOKING_NOTE)}</NoteText>
            <GradientButton title="Chọn người và giờ" onPress={() => navigation.navigate('BookingSlot', { doctorId })} />
          </Card>
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.smMd, marginBottom: spacing.sm },
  headText: { flex: 1 },
  heading: { ...typography.heading, color: colors.textPrimary },
  sub: { ...typography.lead, color: colors.textSecondary },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
