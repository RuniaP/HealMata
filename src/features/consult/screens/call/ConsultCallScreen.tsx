import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ConfirmDialog, GradientButton, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { ApiError, createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { bookingService } from '../../../booking/services/bookingService';
import { DoctorAvatar } from '../../../booking/components';
import { canSimulateDoctor, simulateInterruption } from '../../api/devTools';
import { consultService } from '../../services/consultService';
import { useConsultDeviceStore } from '../../stores/deviceStore';
import { toConsultErrorMessage } from '../../utils/consultErrors';
import { CALL_NOTE, callStatusText } from '../../utils/consultMeta';

type Props = NativeStackScreenProps<AppStackParamList, 'ConsultCall'>;

/**
 * Buổi tư vấn (prototype HM-SCR-61, "Tham gia và nối lại"). Hình và tiếng được mô phỏng, chưa có dịch vụ gọi thật.
 * Nối lại là cùng phiên và cùng lịch. Kết thúc kỹ thuật chưa tự xác nhận dịch vụ hoàn tất.
 */
export function ConsultCallScreen({ navigation, route }: Props) {
  const { bookingId } = route.params;
  const loader = useCallback(async () => {
    const [booking, session] = await Promise.all([bookingService.getBooking(bookingId), consultService.getSession(bookingId)]);
    return { booking, session };
  }, [bookingId]);
  const { status, data, error, reload } = useFocusResource(loader, { mapError: (e) => toConsultErrorMessage(e) });
  const { mic, camera, toggleMic, toggleCamera, reset } = useConsultDeviceStore();
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const leaveKey = useRef<string | null>(null);

  const b = data?.booking;
  const s = data?.session;
  const live = s?.status === 'CONNECTED';
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [live]);

  const onReconnect = async () => {
    if (busy) return;
    setBusy(true);
    setActionError(null);
    try {
      await consultService.reconnectSession(bookingId);
      await reload();
    } catch (e) {
      setActionError(toConsultErrorMessage(e, true));
    } finally {
      setBusy(false);
    }
  };

  const onLeave = async () => {
    if (busy) return;
    leaveKey.current ??= createIdempotencyKey(); // lỗi mạng khi kết thúc: bấm lại dùng cùng khóa
    setBusy(true);
    setActionError(null);
    try {
      await consultService.leaveSession(bookingId, leaveKey.current);
      leaveKey.current = null;
      setAsking(false);
      reset();
      navigation.replace('ConsultAfter', { bookingId });
    } catch (e) {
      setAsking(false);
      setActionError(toConsultErrorMessage(e, true));
      if (e instanceof ApiError && !e.isClientError) {
        leaveKey.current = null;
        void reload();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer tab="Today" title="Buổi tư vấn" onBack={() => navigation.goBack()}>
      {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{error}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {b && s && s.status === 'ENDED' ? (
        <Card>
          <Text style={styles.heading}>Buổi tư vấn đã kết thúc</Text>
          <GradientButton title="Xem kết quả buổi tư vấn" onPress={() => navigation.replace('ConsultAfter', { bookingId })} />
        </Card>
      ) : null}
      {b && s && s.status === 'WAITING' ? (
        <Card>
          <Text style={styles.heading}>Bạn chưa tham gia buổi tư vấn</Text>
          <GradientButton title="Kiểm tra micro và camera" onPress={() => navigation.replace('ConsultDevice', { bookingId })} />
        </Card>
      ) : null}
      {b && s && (s.status === 'CONNECTED' || s.status === 'INTERRUPTED') ? (
        <>
          <View style={styles.stage} accessibilityRole="summary">
            <DoctorAvatar name={b.doctor_name} size={96} />
            <Text style={styles.person}>{b.doctor_name}</Text>
            <Text style={styles.status}>{callStatusText(s, now)}</Text>
            <View style={styles.self} accessibilityLabel="Khung người tham gia">
              <Text style={styles.selfText}>Bạn</Text>
            </View>
          </View>
          <Card>
            <View accessibilityRole="text" accessibilityLiveRegion="polite">
              <Text style={styles.device}>{mic ? 'Micro đang bật' : 'Micro đang tắt'} · {camera ? 'Camera đang bật' : 'Camera đang tắt'}</Text>
            </View>
            <AuthErrorState message={actionError} />
            <PrimaryButton title={mic ? 'Tắt micro' : 'Bật micro'} variant="secondary" onPress={toggleMic} />
            <PrimaryButton title={camera ? 'Tắt camera' : 'Bật camera'} variant="secondary" onPress={toggleCamera} />
            {s.status === 'INTERRUPTED' ? <GradientButton title={busy ? 'Đang nối lại...' : 'Nối lại buổi tư vấn'} onPress={() => void onReconnect()} /> : null}
            {canSimulateDoctor() && s.status === 'CONNECTED' ? (
              <PrimaryButton title="Test: mô phỏng gián đoạn" variant="ghost" onPress={() => { simulateInterruption(bookingId); void reload(); }} />
            ) : null}
            <PrimaryButton title="Kết thúc cuộc gọi" variant="danger" onPress={() => setAsking(true)} />
            <NoteText>{CALL_NOTE}</NoteText>
          </Card>
        </>
      ) : null}

      <ConfirmDialog
        visible={asking}
        title="Kết thúc buổi tư vấn?"
        message="Sau khi kết thúc, bạn không tham gia lại phiên này. Dịch vụ chỉ được xác nhận hoàn tất khi bác sĩ xác nhận."
        onRequestClose={() => setAsking(false)}
        actions={[
          { title: 'Kết thúc cuộc gọi', variant: 'danger', loading: busy, onPress: () => void onLeave() },
          { title: 'Ở lại buổi tư vấn', variant: 'secondary', onPress: () => setAsking(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
  stage: { backgroundColor: colors.mint, borderRadius: 20, minHeight: 240, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, marginBottom: spacing.md },
  person: { ...typography.heading, color: colors.textPrimary, marginTop: spacing.md },
  status: { ...typography.lead, color: colors.textSecondary, marginTop: spacing.xs },
  self: { position: 'absolute', right: spacing.md, bottom: spacing.md, width: 72, height: 96, borderRadius: 12, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  selfText: { ...typography.lead, color: colors.textSecondary },
  device: { ...typography.lead, color: colors.textSecondary, marginBottom: spacing.md },
});
