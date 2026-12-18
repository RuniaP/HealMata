import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, ChoiceChips, ConfirmDialog, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { ApiError, createIdempotencyKey } from '../../../../services/apiClient';
import { colors, typography, spacing } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { useAuthForm } from '../../../auth/hooks';
import { useActiveProfile } from '../../../auth';
import { medicationService } from '../../services';
import {
  AMEND_NOTE,
  AMEND_STATUS_OPTIONS,
  RETRACT_NOTE,
  amendAfterLabel,
  amendBeforeLabel,
  amendSignature,
  buildAmendRequest,
  initialAmendDraft,
  toMedicationErrorMessage,
  validateAmendReason,
  validateReportedNotFuture,
  validateReportedTime,
  type AmendDraft,
} from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'DoseAmend'>;
const FIELDS = ['time', 'reason'] as const;

/** Hiệu chỉnh lần dùng (prototype HM-SCR-13 · s13-edit). */
export function DoseAmendScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { occurrenceId } = route.params;
  const profile = useActiveProfile();
  const profileId = profile?.profileId ?? null;
  const loader = useCallback(() => medicationService.getDoseOccurrence(profileId as string, occurrenceId), [profileId, occurrenceId]);
  const { status, data: occ, error, reload } = useFocusResource(loader, { enabled: !!profileId, mapError: toMedicationErrorMessage });
  const tz = occ?.timezone ?? profile?.timezone ?? 'Asia/Ho_Chi_Minh';

  const [draft, setDraft] = useState<AmendDraft | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const form = useAuthForm(FIELDS);
  // Cùng nội dung → cùng Idempotency-Key khi gửi lại sau lỗi mạng; đổi nội dung → khóa mới.
  const keyRef = useRef<{ sig: string; key: string } | null>(null);

  // Điền giá trị ban đầu một lần khi tải xong (không ghi đè khi màn hình tải lại sau lỗi).
  if (occ && !draft && occ.status === 'CONFIRMED') setDraft(initialAmendDraft(occ, tz));

  const set = <K extends keyof AmendDraft>(key: K, value: AmendDraft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));
  const retract = draft?.status === 'RETRACTED';

  const onReview = () => {
    if (!occ || !draft) return;
    const timeError = retract ? null : validateReportedTime(draft.time) ?? validateReportedNotFuture(occ, draft.time, tz);
    const valid = form.applyErrors({ time: timeError, reason: validateAmendReason(draft.reason) });
    if (!valid) return;
    setActionError(null);
    setReviewing(true);
  };

  const onSave = async () => {
    if (!occ || !draft || !profileId || saving) return;
    const request = buildAmendRequest(occ, draft, tz);
    const sig = amendSignature(request);
    if (!keyRef.current || keyRef.current.sig !== sig) keyRef.current = { sig, key: createIdempotencyKey() };
    setSaving(true);
    try {
      await medicationService.reportDoseEvent(profileId, occ.occurrence_id, request, keyRef.current.key);
      setReviewing(false);
      navigation.goBack(); // về lịch sử (tự tải lại khi focus)
    } catch (e) {
      setReviewing(false);
      setActionError(toMedicationErrorMessage(e, true));
      // Phiên bản đã đổi ở nơi khác: tải lại để lần sau dùng đúng expected_version.
      if (e instanceof ApiError && e.code === 'VERSION_CONFLICT') void reload();
    } finally {
      setSaving(false);
    }
  };

  const notConfirmed = !!occ && occ.status !== 'CONFIRMED';

  return (
    <ScreenContainer tab="Medication" title="Hiệu chỉnh lần dùng" onBack={() => navigation.goBack()}>
      {status === 'loading' && !occ ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !occ ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {notConfirmed ? (
        <Card>
          <NoteText>{tr('Lần dùng này chưa có ghi nhận để hiệu chỉnh. Hãy ghi nhận lần dùng trước.')}</NoteText>
          <PrimaryButton title="Quay lại" variant="secondary" onPress={() => navigation.goBack()} />
        </Card>
      ) : null}
      {occ && draft ? (
        <Card>
          <Text style={styles.heading}>{tr('Sửa thông tin tự báo')}</Text>
          <NoteText>{tr(AMEND_NOTE)}</NoteText>
          <ChoiceChips label="Trạng thái" options={AMEND_STATUS_OPTIONS} value={draft.status} onChange={(v) => set('status', v)} />
          {!retract ? (
            <AuthInput
              label="Thời điểm tự báo (HH:mm)"
              value={draft.time}
              {...form.field('time', (v) => set('time', v))}
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />
          ) : null}
          <AuthInput label="Lý do" value={draft.reason} {...form.field('reason', (v) => set('reason', v))} />
          <AuthErrorState message={actionError} />
          <PrimaryButton title="Xem lại hiệu chỉnh" onPress={onReview} />
        </Card>
      ) : null}

      <ConfirmDialog
        visible={reviewing}
        title="Lưu hiệu chỉnh?"
        onRequestClose={() => setReviewing(false)}
        message={
          occ && draft
            ? `Trước: ${tr(amendBeforeLabel(occ, tz))}\nSau: ${tr(retract ? 'Bỏ xác nhận nhầm' : amendAfterLabel(draft))}\n\n${tr(RETRACT_NOTE)}`
            : undefined
        }
        actions={[
          { title: 'Lưu hiệu chỉnh', variant: 'primary', loading: saving, onPress: onSave },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setReviewing(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
