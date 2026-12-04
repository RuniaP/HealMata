import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, ConfirmDialog, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { ApiError, createIdempotencyKey } from '../../../../services/apiClient';
import { useConnectivityStore } from '../../../../services/connectivity';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { StaffSimulator } from '../../components';
import { supportService } from '../../services/supportService';
import { toSupportErrorMessage } from '../../utils/supportErrors';
import { DECISION_NOTE, NEED_CONNECTION_NOTE, STATUS_LABEL, caseSummaryRows, canAppeal, eventLine, validateFreeText } from '../../utils/supportMeta';

type Props = NativeStackScreenProps<AppStackParamList, 'SupportCaseDetail'>;

/**
 * Theo dõi và bổ sung (prototype HM-SCR-65). Hiện đúng trạng thái và quyết định server trả về.
 * Quyết định biện pháp chưa chứng minh hoàn tiền hoặc hiệu chỉnh tài liệu đã hoàn tất.
 */
export function SupportCaseDetailScreen({ navigation, route }: Props) {
  const { caseId } = route.params;
  const loader = useCallback(() => supportService.getCase(caseId), [caseId]);
  const { status, data: c, error, reload } = useFocusResource(loader, { mapError: (e) => toSupportErrorMessage(e) });
  const [text, setText] = useState('');
  const [textError, setTextError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [needConnection, setNeedConnection] = useState(false);
  const keyRef = useRef<{ sig: string; key: string } | null>(null);

  const onSupplement = async () => {
    if (busy) return;
    const invalid = validateFreeText(text, 'Vui lòng nhập thông tin bổ sung');
    setTextError(invalid);
    if (invalid) return;
    if (useConnectivityStore.getState().isOffline()) return setNeedConnection(true);
    const sig = [caseId, text.trim()].join('|');
    if (!keyRef.current || keyRef.current.sig !== sig) keyRef.current = { sig, key: createIdempotencyKey() };
    setBusy(true);
    setActionError(null);
    setSent(false);
    try {
      await supportService.supplement(caseId, { text: text.trim() }, keyRef.current.key);
      setText('');
      setSent(true);
      await reload();
    } catch (e) {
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
    <ScreenContainer tab="Account" title="Theo dõi phản ánh" onBack={() => navigation.goBack()}>
      {status === 'loading' && !c ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !c ? (
        <Card>
          <Text style={styles.error}>{error}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {c ? (
        <>
          <Card>
            <Text style={styles.heading}>{`Phản ánh ${c.case_id}`}</Text>
            <StatusPill label={STATUS_LABEL[c.status]} tone="warn" />
            <SummaryList rows={caseSummaryRows(c)} />
            <Text style={styles.body}>{c.description}</Text>
            {c.decision ? (
              <>
                <Text style={styles.decision}>{`Kết quả: ${c.decision}`}</Text>
                <NoteText>{DECISION_NOTE}</NoteText>
              </>
            ) : null}
            <View accessibilityRole="list" style={styles.timeline}>
              {c.history.map((e, i) => (
                <Text key={`${e.at}-${i}`} style={styles.event}>{`• ${eventLine(e)}`}</Text>
              ))}
            </View>
          </Card>
          <Card>
            <Text style={styles.heading}>Thông tin bổ sung</Text>
            <AuthInput label="Nội dung bổ sung" value={text} onChangeText={(v) => { setText(v); setTextError(null); setSent(false); }} error={textError} multiline maxLength={2000} />
            <AuthErrorState message={actionError} />
            {sent ? <NoteText>Đã gửi bổ sung. Thông tin được thêm vào dòng thời gian của ca.</NoteText> : null}
            <PrimaryButton title={busy ? 'Đang gửi...' : 'Gửi bổ sung'} variant="secondary" onPress={() => void onSupplement()} />
            {canAppeal(c) ? <PrimaryButton title="Yêu cầu xem xét lại quyết định" variant="secondary" onPress={() => navigation.navigate('SupportAppeal', { caseId })} /> : null}
            <StaffSimulator caseId={caseId} status={c.status} onChanged={() => void reload()} />
            <PrimaryButton title="Tạo phản ánh khác" variant="ghost" onPress={() => navigation.navigate('SupportCreate')} />
          </Card>
        </>
      ) : null}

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
  decision: { ...typography.subtitle, color: colors.textPrimary, marginBottom: spacing.sm },
  timeline: { marginTop: spacing.sm },
  event: { ...typography.helper, color: colors.textSecondary, marginBottom: spacing.xs },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
