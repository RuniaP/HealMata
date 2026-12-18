import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { useActiveProfile } from '../../../auth';
import { familyService } from '../../services';
import { dataScopeText, toFamilyErrorMessage } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'FamilyConfirmRecipient'>;

export function ConfirmRecipientScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { invitationId } = route.params;
  const profile = useActiveProfile();
  const loader = useCallback(() => familyService.api.getInvitation(invitationId), [invitationId]);
  const { status, data: inv, error, reload } = useFocusResource(loader, { mapError: toFamilyErrorMessage });
  const [busy, setBusy] = useState<'confirm' | 'reject' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const confirmKey = useRef(createIdempotencyKey());
  const rejectKey = useRef(createIdempotencyKey());

  const run = async (kind: 'confirm' | 'reject') => {
    if (!inv || busy) return;
    setBusy(kind);
    setActionError(null);
    try {
      if (kind === 'confirm') await familyService.api.confirmInvitation(inv.invitation_id, confirmKey.current);
      else await familyService.api.rejectInvitation(inv.invitation_id, rejectKey.current);
      navigation.navigate('MainTabs', { screen: 'Family' });
    } catch (e) {
      setActionError(toFamilyErrorMessage(e, true));
      setBusy(null);
    }
  };

  return (
    <ScreenContainer tab="Family" title="Xác nhận người nhận" onBack={() => navigation.goBack()}>
      {status === 'loading' && !inv ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !inv ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {inv ? (
        <Card>
          <Text style={styles.title}>{tr('Có đúng là')} {inv.counterpart_name}?</Text>
          <SummaryList
            rows={[
              ['Tài khoản đã nhận', inv.counterpart_email_masked],
              ['Tên hiển thị', inv.counterpart_name],
              ['Dữ liệu của', profile?.displayName ?? inv.profile_name],
              ['Quyền được xem lại', `${dataScopeText(inv.scopes)}${inv.scopes.write ? ' · Nhập hộ' : ''}${inv.scopes.edit ? ' · Hiệu chỉnh' : ''}`],
            ]}
          />
          <NoteText>{tr('Đối chiếu trực tiếp với người bạn muốn chia sẻ trước khi kích hoạt.')}</NoteText>
          <AuthErrorState message={actionError} />
          {inv.status === 'ACCEPTED' ? (
            <>
              <GradientButton title="Đúng người, kích hoạt chia sẻ" onPress={() => void run('confirm')} />
              <PrimaryButton title="Nhận nhầm, hủy lời mời" variant="ghost" loading={busy === 'reject'} disabled={busy !== null} onPress={() => void run('reject')} />
            </>
          ) : (
            <NoteText>{tr('Lời mời này không còn chờ xác nhận.')}</NoteText>
          )}
        </Card>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
