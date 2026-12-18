import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, ConfirmDialog, GradientButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { ApiError, createIdempotencyKey } from '../../../../services/apiClient';
import { useConnectivityStore } from '../../../../services/connectivity';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { supportService } from '../../services/supportService';
import { toSupportErrorMessage } from '../../utils/supportErrors';
import { NEED_CONNECTION_NOTE, NOT_DECIDED_NOTE, appealRows, canAppeal, validateFreeText } from '../../utils/supportMeta';

type Props = NativeStackScreenProps<AppStackParamList, 'SupportAppeal'>;

/** Kháng nghị quyết định (prototype HM-SCR-65 · Appeal). */
export function SupportAppealScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { caseId } = route.params;
  const loader = useCallback(() => supportService.getCase(caseId), [caseId]);
  const { status, data: c, error, reload } = useFocusResource(loader, { mapError: (e) => toSupportErrorMessage(e) });
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [needConnection, setNeedConnection] = useState(false);
  const keyRef = useRef<{ sig: string; key: string } | null>(null);

  const onSubmit = async () => {
    if (!c || busy) return;
    const invalid = validateFreeText(reason, 'Vui lòng nhập lý do và thông tin mới');
    setReasonError(invalid);
    if (invalid) return;
    if (useConnectivityStore.getState().isOffline()) return setNeedConnection(true);
    // Khóa gắn với ca, phiên bản quyết định và lý do: bấm lại sau lỗi mạng không tạo hai kháng nghị.
    const sig = [caseId, c.version, reason.trim()].join('|');
    if (!keyRef.current || keyRef.current.sig !== sig) keyRef.current = { sig, key: createIdempotencyKey() };
    setBusy(true);
    setActionError(null);
    try {
      await supportService.appeal(caseId, { reason: reason.trim(), decision_version: c.version }, keyRef.current.key);
      navigation.goBack(); // chi tiết ca tải lại khi quay về
    } catch (e) {
      setActionError(toSupportErrorMessage(e, true));
      if (e instanceof ApiError && !e.isClientError) {
        keyRef.current = null;
        void reload();
      }
    } finally {
      setBusy(false);
    }
  };

  const onReconnect = async () => {
    if (await useConnectivityStore.getState().probe()) setNeedConnection(false);
  };

  return (
    <ScreenContainer tab="Account" title="Kháng nghị quyết định" onBack={() => navigation.goBack()}>
      {status === 'loading' && !c ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !c ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {c && !canAppeal(c) ? (
        <Card>
          <Text style={styles.heading}>{tr('Chưa thể kháng nghị')}</Text>
          <NoteText>{tr(c.status === 'APPEALED' ? 'Kháng nghị cho quyết định này đang được review.' : NOT_DECIDED_NOTE)}</NoteText>
          <PrimaryButton title="Về chi tiết ca" variant="secondary" onPress={() => navigation.goBack()} />
        </Card>
      ) : null}
      {c && canAppeal(c) ? (
        <Card>
          <Text style={styles.heading}>{tr('Quyết định được yêu cầu xem lại')}</Text>
          <SummaryList rows={appealRows(c)} />
          <AuthInput label="Lý do và thông tin mới" value={reason} onChangeText={(v) => { setReason(v); setReasonError(null); }} error={reasonError} multiline maxLength={2000} />
          <AuthErrorState message={actionError} />
          <GradientButton title={busy ? 'Đang gửi...' : 'Gửi kháng nghị'} onPress={() => void onSubmit()} />
          <PrimaryButton title="Quay lại" variant="ghost" onPress={() => navigation.goBack()} />
        </Card>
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
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
