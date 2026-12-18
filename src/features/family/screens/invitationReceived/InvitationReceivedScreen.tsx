import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ConfirmDialog, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { useCurrentUser } from '../../../auth';
import { canSimulateOtherSide, simulateOwnerConfirmed } from '../../api';
import { familyService } from '../../services';
import { toFamilyErrorMessage } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'FamilyInvitationReceived'>;

/** Lời mời kết nối nhận được (prototype HM-SCR-08): chấp nhận chưa tự mở dữ liệu trước bước xác nhận của chủ hồ sơ. */
export function InvitationReceivedScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { invitationId } = route.params;
  const user = useCurrentUser();
  const loader = useCallback(() => familyService.api.getInvitation(invitationId), [invitationId]);
  const { status, data: inv, error, reload } = useFocusResource(loader, { mapError: toFamilyErrorMessage });
  const [confirmAccept, setConfirmAccept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const acceptKey = useRef(createIdempotencyKey());
  const declineKey = useRef(createIdempotencyKey());

  const onAccept = async () => {
    if (!inv || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      await familyService.api.acceptInvitation(inv.invitation_id, acceptKey.current);
      setConfirmAccept(false);
      await reload();
    } catch (e) {
      setConfirmAccept(false);
      setActionError(toFamilyErrorMessage(e, true));
    } finally {
      setBusy(false);
    }
  };

  const onDecline = async () => {
    if (!inv || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      await familyService.api.declineInvitation(inv.invitation_id, declineKey.current);
      navigation.goBack();
    } catch (e) {
      setActionError(toFamilyErrorMessage(e, true));
      setBusy(false);
    }
  };

  return (
    <ScreenContainer tab="Family" title="Lời mời kết nối" onBack={() => navigation.goBack()}>
      {status === 'loading' && !inv ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !inv ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {inv ? (
        <Card>
          <Text style={styles.title}>{inv.counterpart_name} {tr('muốn chia sẻ với bạn')}</Text>
          <NoteText>{tr('Tài khoản nhận:')} {user?.email ?? ''}</NoteText>
          <SummaryList
            rows={[
              ['Chiều chia sẻ', `${inv.counterpart_name} → Bạn`],
              ['Lịch thuốc', inv.scopes.schedule ? 'Được xem' : 'Không chia sẻ'],
              ['Ghi nhận thuốc', inv.scopes.medicine ? 'Được xem' : 'Không chia sẻ'],
              ['Sức khỏe', inv.scopes.health ? 'Được xem' : 'Không chia sẻ'],
              ['Nhập hộ', inv.scopes.write ? 'Được phép' : 'Không được phép'],
            ]}
          />
          <NoteText>
            {tr(inv.status === 'ACCEPTED'
              ? `Bạn đã nhận lời. Đang chờ ${inv.counterpart_name} xác nhận đúng người.`
              : 'Chấp nhận chưa tự mở dữ liệu trước bước xác nhận của chủ hồ sơ.')}
          </NoteText>
          <AuthErrorState message={actionError} />
          {inv.status === 'PENDING' ? (
            <>
              <PrimaryButton title="Chấp nhận lời mời" onPress={() => setConfirmAccept(true)} />
              <PrimaryButton title="Từ chối" variant="ghost" loading={busy} onPress={onDecline} />
            </>
          ) : null}
          {inv.status === 'ACCEPTED' && canSimulateOtherSide() ? (
            <PrimaryButton
              title="Test: giả lập chủ hồ sơ xác nhận"
              variant="ghost"
              onPress={() => {
                simulateOwnerConfirmed(inv.invitation_id);
                navigation.goBack();
              }}
            />
          ) : null}
        </Card>
      ) : null}

      <ConfirmDialog
        visible={confirmAccept}
        title="Xác nhận nhận lời mời"
        message={`Người chia sẻ: ${inv?.counterpart_name ?? ''}\nNgười nhận: ${user?.fullName ?? ''}\nEmail: ${user?.email ?? ''}\n\nChấp nhận chưa tự mở dữ liệu trước bước xác nhận của chủ hồ sơ. Bạn không chia sẻ dữ liệu của mình theo chiều ngược lại.`}
        onRequestClose={() => setConfirmAccept(false)}
        actions={[
          { title: 'Chấp nhận', variant: 'primary', loading: busy, onPress: onAccept },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setConfirmAccept(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
