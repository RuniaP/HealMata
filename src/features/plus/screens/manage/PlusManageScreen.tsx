import { useTranslation } from '../../../../i18n/language';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ConfirmDialog, GradientButton, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { usePlusEntitlement } from '../../hooks';
import { plusService } from '../../services/plusService';
import { PLUS_STATUS_LABEL, entitlementRows } from '../../utils/plusMeta';
import { toPlusErrorMessage } from '../../utils/plusErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'PlusManage'>;

/** Quản lý Family Plus (prototype HM-SCR-36): xác minh quyền lợi, tắt gia hạn, khôi phục. */
export function PlusManageScreen({ navigation }: Props) {
  const tr = useTranslation();
  const { status, data: e, error, reload } = usePlusEntitlement();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const cancelKey = useRef(createIdempotencyKey());

  const onVerify = async () => {
    setBusy(true);
    setActionError(null);
    try {
      await plusService.verify();
      await reload();
    } catch (err) {
      setActionError(toPlusErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const onCancelRenewal = async () => {
    setBusy(true);
    setActionError(null);
    try {
      await plusService.cancelRenewal(cancelKey.current);
      cancelKey.current = createIdempotencyKey();
      setAsking(false);
      await reload();
    } catch (err) {
      setAsking(false);
      setActionError(toPlusErrorMessage(err, true));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer tab="Account" title="Quản lý Family Plus" onBack={() => navigation.goBack()}>
      {status === 'loading' && !e ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !e ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {e ? (
        <Card>
          <Text style={styles.heading}>{tr('Quyền lợi của bạn')}</Text>
          <StatusPill label={PLUS_STATUS_LABEL[e.status]} tone={e.verified ? 'success' : 'warn'} />
          <SummaryList rows={entitlementRows(e)} />
          <AuthErrorState message={actionError} />
          {e.status === 'PENDING' ? <PrimaryButton title={busy ? 'Đang kiểm tra...' : 'Kiểm tra trạng thái xác minh'} onPress={() => void onVerify()} /> : null}
          {e.verified ? (
            <>
              <PrimaryButton title="Quản lý gia hạn" variant="secondary" disabled={!e.renew} onPress={() => setAsking(true)} />
              {!e.renew ? <NoteText>{tr('Gia hạn đã tắt. Bạn vẫn dùng quyền lợi đến hết kỳ đã thanh toán.')}</NoteText> : null}
              <GradientButton title="Tạo báo cáo mở rộng" onPress={() => navigation.navigate('ReportPrepare', {})} />
            </>
          ) : (
            <GradientButton title="Xem Family Plus" onPress={() => navigation.navigate('Subscription')} />
          )}
          <PrimaryButton title="Khôi phục giao dịch" variant="secondary" onPress={() => navigation.navigate('PlusRestore')} />
        </Card>
      ) : null}

      <ConfirmDialog
        visible={asking}
        title="Tắt gia hạn tự động?"
        message="Bạn vẫn dùng quyền lợi đến hết kỳ đã thanh toán. Hủy gia hạn không tự tạo yêu cầu hoàn tiền."
        onRequestClose={() => setAsking(false)}
        actions={[
          { title: 'Tắt gia hạn', variant: 'danger', loading: busy, onPress: onCancelRenewal },
          { title: 'Tiếp tục gia hạn', variant: 'secondary', onPress: () => setAsking(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
