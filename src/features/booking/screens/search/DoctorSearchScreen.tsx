import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, MenuRow, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { bookingService } from '../../services/bookingService';
import { BEFORE_BOOKING_NOTE, formatVnd } from '../../utils/bookingMeta';
import { toBookingErrorMessage } from '../../utils/bookingErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'DoctorSearch'>;

/** Chọn bác sĩ (prototype HM-SCR-49): tìm theo tên hoặc chuyên khoa. */
export function DoctorSearchScreen({ navigation }: Props) {
  const tr = useTranslation();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(t);
  }, [query]);
  const loader = useCallback(() => bookingService.listDoctors(debounced), [debounced]);
  const { status, data, error, reload } = useFocusResource(loader, { mapError: (e) => toBookingErrorMessage(e) });
  const items = data?.items ?? [];

  return (
    <ScreenContainer tab="Today" title="Chọn bác sĩ" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.heading}>{tr('Tư vấn cùng bác sĩ')}</Text>
        <AuthInput label="Tìm theo tên hoặc chuyên khoa" value={query} onChangeText={setQuery} placeholder="Ví dụ: nội tổng quát" autoCorrect={false} />
        <NoteText>{tr(BEFORE_BOOKING_NOTE)}</NoteText>
      </Card>
      {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {data && items.length === 0 ? (
        <Card>
          <Text style={styles.heading}>{tr('Không có kết quả phù hợp')}</Text>
          <NoteText>{tr('Hãy thử tên hoặc chuyên khoa khác. HealMata không tự chọn thay bác sĩ cho bạn.')}</NoteText>
          <PrimaryButton title="Xóa điều kiện tìm kiếm" variant="secondary" onPress={() => setQuery('')} />
        </Card>
      ) : null}
      {items.length > 0 ? (
        <Card style={styles.list}>
          {items.map((d, i) => (
            <MenuRow
              key={d.doctor_id}
              icon="person-circle-outline"
              title={d.name}
              subtitle={tr(`${d.specialty} · ${d.experience} · ${formatVnd(d.price_vnd)}`)}
              onPress={() => navigation.navigate('DoctorProfile', { doctorId: d.doctor_id })}
              isLast={i === items.length - 1}
            />
          ))}
        </Card>
      ) : null}
      <NoteText>{tr('Hồ sơ bác sĩ là dữ liệu minh họa.')}</NoteText>
      <PrimaryButton title="Lịch tư vấn của tôi" variant="ghost" onPress={() => navigation.navigate('BookingList')} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
  list: { padding: 0, overflow: 'hidden' },
});
