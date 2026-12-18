import { useTranslation } from '../../../../i18n/language';
import React, { useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, ChoiceChips, GradientButton, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { canSimulateStore, plusService } from '../../services/plusService';
import type { PlusStatus, StoreResult } from '../../types';
import { STORE_RESULT_OPTIONS, restoreMessage, validateReceipt } from '../../utils/plusMeta';
import { toPlusErrorMessage } from '../../utils/plusErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'PlusRestore'>;

/** Khôi phục giao dịch (prototype HM-SCR-36 · Restore): chỉ khôi phục giao dịch gắn với tài khoản cửa hàng và tài khoản HealMata tương ứng. */
export function PlusRestoreScreen({ navigation }: Props) {
  const tr = useTranslation();
  const simulate = canSimulateStore();
  const [receipt, setReceipt] = useState(simulate ? 'STORE-DEMO-001' : '');
  const [result, setResult] = useState<StoreResult>('found');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<PlusStatus | null>(null);
  const [busy, setBusy] = useState(false);
  // Cùng mã giao dịch và kết quả thì cùng khóa; đổi nội dung thì khóa mới.
  const keyRef = useRef<{ sig: string; key: string } | null>(null);

  const onRestore = async () => {
    const e = validateReceipt(receipt);
    setFieldError(e);
    if (e || busy) return;
    const sig = `${receipt.trim()}|${result}`;
    if (!keyRef.current || keyRef.current.sig !== sig) keyRef.current = { sig, key: createIdempotencyKey() };
    setBusy(true);
    setActionError(null);
    setOutcome(null);
    try {
      const dto = await plusService.restore({ store_receipt: receipt.trim(), ...(simulate ? { simulated_store_result: result } : {}) }, keyRef.current.key);
      setOutcome(dto.status);
    } catch (err) {
      setActionError(toPlusErrorMessage(err, true));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer tab="Account" title="Khôi phục giao dịch" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.heading}>{tr('Kiểm tra đúng tài khoản')}</Text>
        <NoteText>{tr('Chỉ khôi phục giao dịch gắn với tài khoản cửa hàng và tài khoản HealMata tương ứng.')}</NoteText>
        <AuthInput label="Mã giao dịch cửa hàng" value={receipt} onChangeText={(v) => { setReceipt(v); setFieldError(null); }} error={fieldError} autoCapitalize="characters" autoCorrect={false} />
        {simulate ? <ChoiceChips label="Kết quả cửa hàng để test" options={STORE_RESULT_OPTIONS} value={result} onChange={setResult} /> : null}
        <AuthErrorState message={actionError} />
        {outcome ? <NoteText>{tr(restoreMessage(outcome))}</NoteText> : null}
        <GradientButton title={busy ? 'Đang kiểm tra...' : 'Kiểm tra và khôi phục'} onPress={() => void onRestore()} />
        {outcome ? <PrimaryButton title="Xem quyền lợi" variant="secondary" onPress={() => navigation.replace('PlusManage')} /> : null}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
