import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ConfirmDialog, GradientButton, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, radius, sizes, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { canSimulateOtherSide, simulateRecipientAccepted } from '../../api';
import { familyService } from '../../services';
import { invitationStatus, toFamilyErrorMessage } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'FamilyInviteShare'>;

/** Lời mời của bạn (prototype HM-SCR-07 share): mã lời mời, trạng thái, hủy lời mời. */
export function InviteShareScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { invitationId } = route.params;
  const loader = useCallback(() => familyService.api.getInvitation(invitationId), [invitationId]);
  const { status, data: inv, error, reload } = useFocusResource(loader, { mapError: toFamilyErrorMessage });
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const cancelKey = useRef(createIdempotencyKey());

  const open = inv?.status === 'PENDING' || inv?.status === 'ACCEPTED';
  const st = inv ? invitationStatus(inv) : null;

  const onShare = async () => {
    if (!inv?.code) return;
    try {
      await Share.share({ message: tr(`Mã lời mời HealMata: ${inv.code}`) });
    } catch {
      setActionError('Không mở được chia sẻ. Hãy ghi lại mã lời mời.');
    }
  };

  const onCancel = async () => {
    if (!inv || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      await familyService.api.cancelInvitation(inv.invitation_id, cancelKey.current);
      setConfirmCancel(false);
      navigation.goBack();
    } catch (e) {
      setConfirmCancel(false);
      setActionError(toFamilyErrorMessage(e, true));
      setBusy(false);
    }
  };

  return (
    <ScreenContainer tab="Family" title="Lời mời của bạn" onBack={() => navigation.goBack()}>
      {status === 'loading' && !inv ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !inv ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {inv && st ? (
        <>
          <Card>
            <View style={styles.iconBox}>
              <Ionicons name="mail-outline" size={sizes.icon.lg} color={colors.success} />
            </View>
            <Text style={styles.title}>{tr(open ? 'Đã tạo lời mời' : 'Lời mời đã đóng')}</Text>
            <StatusPill label={open ? st.label : inv.status === 'CANCELLED' ? 'Đã hủy' : 'Đã đóng'} tone={open ? st.tone : 'warn'} />
            <SummaryList
              rows={[
                ['Mã lời mời', inv.code ?? '—'],
                ['Người nhận', inv.counterpart_name],
                ['Email', inv.counterpart_email_masked],
                ['Trạng thái', inv.status === 'ACCEPTED' ? 'Chờ bạn xác nhận đúng người' : 'Chưa cấp quyền dữ liệu'],
              ]}
            />
            <AuthErrorState message={actionError} />
            {inv.status === 'ACCEPTED' ? (
              <GradientButton title="Xác nhận đúng người nhận" onPress={() => navigation.navigate('FamilyConfirmRecipient', { invitationId: inv.invitation_id })} />
            ) : null}
            {open && inv.code ? <PrimaryButton title="Chia sẻ mã lời mời" variant="secondary" onPress={onShare} /> : null}
            {open ? <PrimaryButton title="Hủy lời mời đang chờ" variant="ghost" onPress={() => setConfirmCancel(true)} /> : null}
          </Card>
          {canSimulateOtherSide() && inv.status === 'PENDING' ? (
            <>
              <NoteText>{tr('Bản thử nghiệm: bấm nút dưới để giả lập người nhận chấp nhận lời mời.')}</NoteText>
              <PrimaryButton
                title="Test: giả lập người nhận chấp nhận"
                variant="ghost"
                onPress={() => {
                  simulateRecipientAccepted(inv.invitation_id);
                  void reload();
                }}
              />
            </>
          ) : null}
        </>
      ) : null}

      <ConfirmDialog
        visible={confirmCancel}
        title="Hủy lời mời?"
        message={`Lời mời cho ${inv?.counterpart_name ?? ''} sẽ bị hủy. Chưa có dữ liệu nào được chia sẻ.`}
        onRequestClose={() => setConfirmCancel(false)}
        actions={[
          { title: 'Hủy lời mời', variant: 'danger', loading: busy, onPress: onCancel },
          { title: 'Giữ lời mời', variant: 'secondary', onPress: () => setConfirmCancel(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  iconBox: { width: sizes.largeIcon.size, height: sizes.largeIcon.size, borderRadius: radius.lg, backgroundColor: colors.successSurface, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: spacing.md },
  title: { ...typography.heading, color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
