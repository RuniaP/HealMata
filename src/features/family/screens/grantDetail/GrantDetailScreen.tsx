import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ConfirmDialog, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { useActiveProfile } from '../../../auth';
import { familyService, syncSharedProfiles } from '../../services';
import { scopeRows, toFamilyErrorMessage } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'FamilyGrantDetail'>;

/** Quyền kết nối (prototype HM-SCR-17): xem phạm vi, giảm quyền, ngừng chia sẻ (chủ hồ sơ) hoặc rời quyền (người nhận). */
export function GrantDetailScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { grantId } = route.params;
  const activeProfile = useActiveProfile();
  const loader = useCallback(() => familyService.api.getGrant(grantId), [grantId]);
  const { status, data: g, error, reload } = useFocusResource(loader, { mapError: toFamilyErrorMessage });
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const key = useRef(createIdempotencyKey());

  const isOwner = g?.direction === 'OUTGOING';
  const active = g?.status === 'ACTIVE';

  const onStop = async () => {
    if (!g || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      const body = { expected_version: g.version };
      if (isOwner) await familyService.api.revokeGrant(g.grant_id, body, key.current);
      else await familyService.api.leaveGrant(g.grant_id, body, key.current);
      setConfirm(false);
      // Ở lại màn này để thấy "Đã ngừng chia sẻ" (prototype: giao dịch xong về s17).
      await syncSharedProfiles().catch(() => undefined);
      await reload();
    } catch (e) {
      setConfirm(false);
      setActionError(toFamilyErrorMessage(e, true));
    } finally {
      setBusy(false);
    }
  };

  const direction = g ? (isOwner ? `${g.profile_name || activeProfile?.displayName || tr('Bạn')} → ${g.counterpart_name}` : `${g.counterpart_name} → ${tr('Bạn')}`) : '';

  return (
    <ScreenContainer tab="Family" title="Quyền kết nối" onBack={() => navigation.goBack()}>
      {status === 'loading' && !g ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !g ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {g ? (
        <Card>
          <Text style={styles.title}>{direction}</Text>
          <StatusPill label={active ? 'Đang hiệu lực' : 'Đã ngừng chia sẻ'} tone={active ? 'success' : 'warn'} />
          <SummaryList rows={scopeRows(g.scopes)} />
          <NoteText>{tr('Thay đổi chỉ áp dụng cho chiều chia sẻ này.')}</NoteText>
          <AuthErrorState message={actionError} />
          {active && isOwner ? (
            <>
              <PrimaryButton title="Điều chỉnh giảm quyền" variant="secondary" onPress={() => navigation.navigate('FamilyGrantReduce', { grantId: g.grant_id })} />
              <PrimaryButton title="Ngừng toàn bộ chia sẻ" variant="ghost" onPress={() => setConfirm(true)} />
            </>
          ) : null}
          {active && !isOwner ? <PrimaryButton title="Rời quyền đang nhận" variant="ghost" onPress={() => setConfirm(true)} /> : null}
        </Card>
      ) : null}
      {g ? <PrimaryButton title="Về gia đình" variant="ghost" onPress={() => navigation.navigate('MainTabs', { screen: 'Family' })} /> : null}

      <ConfirmDialog
        visible={confirm}
        title={isOwner ? `Ngừng chia sẻ cho ${g?.counterpart_name ?? ''}?` : 'Rời quyền đang nhận?'}
        message={`Quyền truy cập chiều ${direction} sẽ dừng. Các ghi nhận đã lưu vẫn giữ tác giả; bản sao đã tải ngoài app có giới hạn thu hồi.`}
        onRequestClose={() => setConfirm(false)}
        actions={[
          { title: isOwner ? 'Ngừng chia sẻ' : 'Xác nhận rời', variant: 'danger', loading: busy, onPress: onStop },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setConfirm(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
