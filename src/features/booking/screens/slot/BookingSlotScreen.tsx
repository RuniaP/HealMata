import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, CheckboxRow, Card, ChoiceChips, GradientButton, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useCurrentUser } from '../../../auth';
import { AuthErrorState } from '../../../auth/components';
import { bookingService } from '../../services/bookingService';
import { defaultBookingDate, validateSlotForm } from '../../utils/bookingMeta';
import { toBookingErrorMessage } from '../../utils/bookingErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'BookingSlot'>;

/** Người được tư vấn và giờ (prototype HM-SCR-51): người đặt và người trả tiền có thể khác người được tư vấn. */
export function BookingSlotScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { doctorId } = route.params;
  const user = useCurrentUser();
  // Hồ sơ của mình và hồ sơ được chia sẻ còn hiệu lực (người chăm sóc đặt hộ).
  const patients = useMemo(() => [...(user?.profiles ?? []), ...(user?.sharedProfiles ?? []).filter((p) => p.access?.active)], [user]);
  const [patientId, setPatientId] = useState('');
  const [date, setDate] = useState(() => defaultBookingDate());
  const [slot, setSlot] = useState('');
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [holding, setHolding] = useState(false);
  const keyRef = useRef<{ sig: string; key: string } | null>(null);

  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date.trim());
  const loader = useCallback(() => bookingService.listSlots(doctorId, date.trim()), [doctorId, date]);
  const slots = useFocusResource(loader, { enabled: validDate, mapError: (e) => toBookingErrorMessage(e) });
  const available = (slots.data?.items ?? []).filter((s) => s.available);
  const full = (slots.data?.items ?? []).filter((s) => !s.available).map((s) => s.slot);

  const pid = patientId || patients[0]?.profileId || '';
  const patient = patients.find((p) => p.profileId === pid);

  const onHold = async () => {
    if (holding) return;
    const found = validateSlotForm({ patientProfileId: pid, date, slot, reason, confirmed });
    setErrors({ ...found });
    if (found || !patient) return;
    const sig = [doctorId, pid, date.trim(), slot, reason.trim()].join('|');
    if (!keyRef.current || keyRef.current.sig !== sig) keyRef.current = { sig, key: createIdempotencyKey() };
    setHolding(true);
    setActionError(null);
    try {
      const hold = await bookingService.holdSlot(
        { doctor_id: doctorId, patient_profile_id: pid, patient_name: patient.displayName, payer_name: user?.fullName || user?.email || '', date: date.trim(), slot, reason: reason.trim(), confirmed_patient: true },
        keyRef.current.key,
      );
      navigation.navigate('BookingReview', { holdId: hold.hold_id });
    } catch (e) {
      setActionError(toBookingErrorMessage(e, true));
      void slots.reload(); // có thể khung giờ vừa bị người khác giữ
    } finally {
      setHolding(false);
    }
  };

  return (
    <ScreenContainer tab="Today" title="Chọn người và giờ" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.heading}>{tr('Người được tư vấn')}</Text>
        <ChoiceChips label="Người được tư vấn" personalLabels options={patients.map((p) => ({ value: p.profileId, label: p.access ? tr(`${p.displayName} (được chia sẻ)`) : p.displayName }))} value={pid} onChange={setPatientId} />
        {errors.patient ? <Text style={styles.error}>{tr(errors.patient)}</Text> : null}
        <AuthInput label="Ngày (YYYY-MM-DD)" value={date} onChangeText={(v) => { setDate(v); setSlot(''); setErrors((e) => ({ ...e, date: undefined })); }} error={errors.date} maxLength={10} keyboardType="numbers-and-punctuation" />
        {slots.status === 'loading' && !slots.data ? <NoteText>{tr('Đang kiểm tra khung giờ...')}</NoteText> : null}
        {slots.data && available.length > 0 ? <ChoiceChips label="Khung giờ (UTC+7)" options={available.map((s) => ({ value: s.slot, label: s.label }))} value={slot} onChange={(v) => { setSlot(v); setErrors((e) => ({ ...e, slot: undefined })); }} /> : null}
        {slots.data && available.length === 0 ? <NoteText>{tr('Ngày này đã hết chỗ. Hãy chọn ngày khác.')}</NoteText> : null}
        {full.length > 0 && available.length > 0 ? <NoteText>{tr(`Đã hết chỗ: ${full.join(', ')}.`)}</NoteText> : null}
        {errors.slot ? <Text style={styles.error}>{tr(errors.slot)}</Text> : null}
        <AuthInput label="Lý do tư vấn" value={reason} onChangeText={(v) => { setReason(v); setErrors((e) => ({ ...e, reason: undefined })); }} error={errors.reason} placeholder="Trao đổi về chăm sóc hằng ngày." multiline />
        <CheckboxRow label="Tôi đã xác nhận đúng người được tư vấn" checked={confirmed} onChange={(v) => { setConfirmed(v); setErrors((e) => ({ ...e, consent: undefined })); }} />
        {errors.consent ? <Text style={styles.error}>{tr(errors.consent)}</Text> : null}
        <NoteText>{tr('Giữ chỗ 5 phút khi tiếp tục. Chưa tính phí ở bước này.')}</NoteText>
        <AuthErrorState message={actionError} />
        <GradientButton title={holding ? 'Đang giữ chỗ...' : 'Giữ chỗ và xem lại'} onPress={() => void onHold()} />
        <PrimaryButton title="Quay lại hồ sơ bác sĩ" variant="ghost" onPress={() => navigation.goBack()} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
