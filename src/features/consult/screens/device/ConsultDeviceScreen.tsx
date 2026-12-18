import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppIcon, Card, ConfirmDialog, GradientButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { ApiError, createIdempotencyKey } from '../../../../services/apiClient';
import { useConnectivityStore } from '../../../../services/connectivity';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { bookingService } from '../../../booking/services/bookingService';
import { consultService } from '../../services/consultService';
import { useConsultDeviceStore } from '../../stores/deviceStore';
import { toConsultErrorMessage } from '../../utils/consultErrors';
import { DEVICE_SIM_NOTE, NEED_CONFIRMED_NOTE, deviceRows } from '../../utils/consultMeta';

type Props = NativeStackScreenProps<AppStackParamList, 'ConsultDevice'>;

/** Kiểm tra thiết bị (prototype HM-SCR-60). */
export function ConsultDeviceScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { bookingId } = route.params;
  const loader = useCallback(async () => {
    const [booking, session] = await Promise.all([bookingService.getBooking(bookingId), consultService.getSession(bookingId)]);
    return { booking, session };
  }, [bookingId]);
  const { status, data, error, reload } = useFocusResource(loader, { mapError: (e) => toConsultErrorMessage(e) });
  const { mic, camera, toggleMic, toggleCamera } = useConsultDeviceStore();
  const offline = useConnectivityStore((s) => !s.online || s.simulatedOffline);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [needConnection, setNeedConnection] = useState(false);
  const keyRef = useRef<string | null>(null);

  const b = data?.booking;
  const s = data?.session;

  const onJoin = async () => {
    if (!b || busy) return;
    if (b.status !== 'CONFIRMED') return setActionError(NEED_CONFIRMED_NOTE);
    if (useConnectivityStore.getState().isOffline()) return setNeedConnection(true);
    keyRef.current ??= createIdempotencyKey(); // lỗi mạng khi tham gia: bấm lại dùng cùng khóa
    setBusy(true);
    setActionError(null);
    try {
      await consultService.joinSession(bookingId, keyRef.current);
      keyRef.current = null;
      navigation.replace('ConsultCall', { bookingId });
    } catch (e) {
      setActionError(toConsultErrorMessage(e, true));
      if (e instanceof ApiError && !e.isClientError) {
        keyRef.current = null;
        void reload();
      }
    } finally {
      setBusy(false);
    }
  };

  const onReconnect = async () => {
    const online = await useConnectivityStore.getState().probe();
    if (online) setNeedConnection(false);
  };

  return (
    <ScreenContainer tab="Today" title="Kiểm tra thiết bị" onBack={() => navigation.goBack()}>
      {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {b && s ? (
        <Card>
          <Text style={styles.heading}>{tr('Sẵn sàng tham gia?')}</Text>
          <View style={styles.preview} accessibilityLabel={tr('Khung xem camera minh họa')}>
            <AppIcon name={camera ? 'videocam-outline' : 'videocam-off-outline'} size={40} color={colors.textSecondary} />
            <Text style={styles.previewText}>{tr('Khung xem camera minh họa')}</Text>
          </View>
          <SummaryList rows={deviceRows(mic, camera, offline)} />
          <AuthErrorState message={actionError} />
          <PrimaryButton title={mic ? 'Tắt micro' : 'Bật micro'} variant="secondary" onPress={toggleMic} />
          <PrimaryButton title={camera ? 'Tắt camera' : 'Bật camera'} variant="secondary" onPress={toggleCamera} />
          {s.status === 'ENDED' ? (
            <>
              <NoteText>{tr('Buổi tư vấn này đã kết thúc.')}</NoteText>
              <GradientButton title="Xem kết quả buổi tư vấn" onPress={() => navigation.replace('ConsultAfter', { bookingId })} />
            </>
          ) : (
            <GradientButton title={busy ? 'Đang tham gia...' : s.status === 'WAITING' ? 'Tham gia buổi tư vấn' : 'Nối lại buổi tư vấn'} onPress={() => void onJoin()} />
          )}
          <NoteText>{tr(DEVICE_SIM_NOTE)}</NoteText>
        </Card>
      ) : null}

      <ConfirmDialog
        visible={needConnection}
        title="Cần kết nối để tiếp tục"
        message="Thao tác này chưa được gửi. Bản nhập vẫn được giữ trên máy."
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
  preview: { height: 140, borderRadius: 16, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  previewText: { ...typography.lead, color: colors.textSecondary, marginTop: spacing.sm },
});
