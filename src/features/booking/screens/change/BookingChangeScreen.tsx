import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, CheckboxRow, ChoiceChips, GradientButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { bookingService } from '../../services/bookingService';
import { CHANGE_KEEP_NOTE, bookingRows, validateChangeForm } from '../../utils/bookingMeta';
import { toBookingErrorMessage } from '../../utils/bookingErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'BookingChange'>;

/** Chọn lịch thay thế (prototype HM-SCR-51 · Change). */
export function BookingChangeScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { bookingId } = route.params;
  const loader = useCallback(async () => {
    const [booking, policy] = await Promise.all([bookingService.getBooking(bookingId), bookingService.getPolicy(bookingId)]);
    return { booking, policy };
  }, [bookingId]);
  const { status, data, error, reload } = useFocusResource(loader, { mapError: (e) => toBookingErrorMessage(e) });
  const b = data?.booking;

  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState('');
  const [reason, setReason] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const dateValue = date ?? b?.date ?? '';
  const reasonValue = reason ?? b?.reason ?? '';
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(dateValue.trim());
  const slotLoader = useCallback(() => bookingService.listSlots(b?.doctor_id ?? '', dateValue.trim()), [b?.doctor_id, dateValue]);
  const slots = useFocusResource(slotLoader, { enabled: !!b && validDate, mapError: (e) => toBookingErrorMessage(e) });
  const available = (slots.data?.items ?? []).filter((s) => s.available);
  const full = (slots.data?.items ?? []).filter((s) => !s.available).map((s) => s.slot);

  const onReview = () => {
    if (!b) return;
    const found = validateChangeForm({ date: dateValue, slot, reason: reasonValue, confirmed }, { date: b.date, slot: b.slot });
    setErrors({ ...found });
    if (found) return;
    navigation.navigate('BookingChangeReview', { bookingId, date: dateValue.trim(), slot, reason: reasonValue.trim() });
  };

  const blocked = data && !data.policy.can_change;

  return (
    <ScreenContainer tab="Today" title="Chọn lịch thay thế" onBack={() => navigation.goBack()}>
      {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {b && blocked ? (
        <Card>
          <Text style={styles.heading}>{tr('Không đổi được lịch này')}</Text>
          <NoteText>{tr('Lịch đã quá thời hạn đổi hoặc chưa được xác nhận. Lịch hiện tại được giữ nguyên.')}</NoteText>
          <PrimaryButton title="Về chi tiết lịch" variant="secondary" onPress={() => navigation.goBack()} />
        </Card>
      ) : null}
      {b && !blocked ? (
        <Card>
          <Text style={styles.heading}>{tr('Lịch hiện tại')}</Text>
          <SummaryList rows={bookingRows(b)} />
          <Text style={styles.heading}>{tr('Lịch thay thế')}</Text>
          <AuthInput label="Ngày (YYYY-MM-DD)" value={dateValue} onChangeText={(v) => { setDate(v); setSlot(''); setErrors((e) => ({ ...e, date: undefined, slot: undefined })); }} error={errors.date} maxLength={10} keyboardType="numbers-and-punctuation" />
          {slots.status === 'loading' && !slots.data ? <NoteText>{tr('Đang kiểm tra khung giờ...')}</NoteText> : null}
          {slots.data && available.length > 0 ? <ChoiceChips label="Khung giờ (UTC+7)" options={available.map((s) => ({ value: s.slot, label: s.label }))} value={slot} onChange={(v) => { setSlot(v); setErrors((e) => ({ ...e, slot: undefined })); }} /> : null}
          {slots.data && available.length === 0 ? <NoteText>{tr('Ngày này đã hết chỗ. Hãy chọn ngày khác.')}</NoteText> : null}
          {full.length > 0 && available.length > 0 ? <NoteText>{tr(`Đã hết chỗ: ${full.join(', ')}.`)}</NoteText> : null}
          {errors.slot ? <Text style={styles.error}>{tr(errors.slot)}</Text> : null}
          <AuthInput label="Lý do tư vấn" value={reasonValue} onChangeText={(v) => { setReason(v); setErrors((e) => ({ ...e, reason: undefined })); }} error={errors.reason} multiline />
          <CheckboxRow label="Tôi đã xác nhận đúng người được tư vấn" checked={confirmed} onChange={(v) => { setConfirmed(v); setErrors((e) => ({ ...e, consent: undefined })); }} />
          {errors.consent ? <Text style={styles.error}>{tr(errors.consent)}</Text> : null}
          <NoteText>{tr(CHANGE_KEEP_NOTE)}</NoteText>
          <GradientButton title="Xem lại lịch mới" onPress={onReview} />
          <PrimaryButton title="Giữ lịch hiện tại" variant="ghost" onPress={() => navigation.goBack()} />
        </Card>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
