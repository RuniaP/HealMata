import React, { useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, CheckboxRow, ChoiceChips, ConfirmDialog, GradientButton, NoteText, ScreenContainer, SummaryList } from '../../../../components';
import { ApiError, createIdempotencyKey } from '../../../../services/apiClient';
import { useConnectivityStore } from '../../../../services/connectivity';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { supportService } from '../../services/supportService';
import { toSupportErrorMessage } from '../../utils/supportErrors';
import { ATTACHMENT_NOTE, CATEGORY_OPTIONS, NEED_CONNECTION_NOTE, RECEIPT_NOTE, reviewRows, validateCaseForm, type CaseFormErrors } from '../../utils/supportMeta';

type Props = NativeStackScreenProps<AppStackParamList, 'SupportCreate'>;

/**
 * Gửi phản ánh (prototype HM-SCR-64). Xem lại nội dung rồi mới gửi.
 * Tiếp nhận chưa là kết luận và chưa tự thay đổi tiền hay tài liệu. Cần có mạng: không xếp hàng chờ gửi sau.
 */
export function SupportCreateScreen({ navigation, route }: Props) {
  const [category, setCategory] = useState(route.params?.category ?? 'TECHNICAL');
  const [reference, setReference] = useState(route.params?.reference ?? '');
  const [description, setDescription] = useState('');
  const [attachment, setAttachment] = useState('');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<CaseFormErrors>({});
  const [reviewing, setReviewing] = useState(false);
  const [needConnection, setNeedConnection] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const keyRef = useRef<{ sig: string; key: string } | null>(null);

  const form = { category, reference, description, attachment, consent };
  const clear = (k: keyof CaseFormErrors) => setErrors((e) => ({ ...e, [k]: undefined }));

  const onReview = () => {
    const found = validateCaseForm(form);
    setErrors({ ...found });
    if (found) return;
    setActionError(null);
    setReviewing(true);
  };

  const onSubmit = async () => {
    if (busy) return;
    if (useConnectivityStore.getState().isOffline()) {
      setReviewing(false);
      return setNeedConnection(true);
    }
    // Cùng nội dung dùng lại cùng khóa: bấm lại sau lỗi mạng không tạo hai ca.
    const sig = [category, reference.trim(), description.trim(), attachment.trim()].join('|');
    if (!keyRef.current || keyRef.current.sig !== sig) keyRef.current = { sig, key: createIdempotencyKey() };
    setBusy(true);
    setActionError(null);
    try {
      const c = await supportService.createCase({ category, reference: reference.trim(), description: description.trim(), attachment_name: attachment.trim() || null, confirmed: true }, keyRef.current.key);
      setReviewing(false);
      navigation.replace('SupportCaseDetail', { caseId: c.case_id });
    } catch (e) {
      setReviewing(false);
      setActionError(toSupportErrorMessage(e, true));
      if (e instanceof ApiError && !e.isClientError) keyRef.current = null; // lỗi đã rõ: lần sau là ý định mới
    } finally {
      setBusy(false);
    }
  };

  const onReconnect = async () => {
    if (await useConnectivityStore.getState().probe()) setNeedConnection(false);
  };

  return (
    <ScreenContainer tab="Account" title="Gửi phản ánh" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.heading}>Chúng tôi có thể hỗ trợ gì?</Text>
        <ChoiceChips label="Nhóm phản ánh" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />
        <AuthInput label="Mã lịch / tham chiếu (tùy chọn)" value={reference} onChangeText={(v) => { setReference(v); clear('reference'); }} error={errors.reference} maxLength={64} autoCapitalize="characters" />
        <AuthInput label="Mô tả sự việc" value={description} onChangeText={(v) => { setDescription(v); clear('description'); }} error={errors.description} multiline maxLength={2000} />
        <AuthInput label="Tên tệp minh chứng (tùy chọn)" value={attachment} onChangeText={(v) => { setAttachment(v); clear('attachment'); }} error={errors.attachment} maxLength={128} />
        <NoteText>{ATTACHMENT_NOTE}</NoteText>
        <CheckboxRow label="Tôi đã xem lại nội dung và đồng ý gửi để xử lý" checked={consent} onChange={(v) => { setConsent(v); clear('consent'); }} />
        {errors.consent ? <Text style={styles.error}>{errors.consent}</Text> : null}
        <AuthErrorState message={actionError} />
        <GradientButton title="Xem lại phản ánh" onPress={onReview} />
      </Card>

      <ConfirmDialog
        visible={reviewing}
        title="Xem lại phản ánh"
        onRequestClose={() => setReviewing(false)}
        actions={[
          { title: 'Gửi phản ánh', variant: 'primary', loading: busy, onPress: () => void onSubmit() },
          { title: 'Chỉnh sửa', variant: 'secondary', onPress: () => setReviewing(false) },
        ]}
      >
        <SummaryList rows={reviewRows(form)} />
        <Text style={styles.body}>{description.trim()}</Text>
        <NoteText>{RECEIPT_NOTE}</NoteText>
      </ConfirmDialog>
      <ConfirmDialog
        visible={needConnection}
        title="Cần kết nối để tiếp tục"
        message={NEED_CONNECTION_NOTE}
        onRequestClose={() => setNeedConnection(false)}
        actions={[
          { title: 'Kết nối lại', variant: 'primary', onPress: () => void onReconnect() },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setNeedConnection(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  body: { ...typography.lead, color: colors.textPrimary, marginVertical: spacing.md },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
