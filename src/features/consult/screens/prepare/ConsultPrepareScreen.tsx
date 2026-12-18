import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, CheckboxRow, ConfirmDialog, GradientButton, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { ApiError, createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useAuthStore } from '../../../auth/stores/authStore';
import { AuthErrorState } from '../../../auth/components';
import { bookingService } from '../../../booking/services/bookingService';
import { bookingRows } from '../../../booking/utils/bookingMeta';
import { useReportStore } from '../../../reports/stores/reportStore';
import { consultService } from '../../services/consultService';
import { toConsultErrorMessage } from '../../utils/consultErrors';
import {
  DEFAULT_PACKET_CHECKS, NEED_CONFIRMED_NOTE, NO_READY_REPORT_NOTE, PACKET_CHECK_LABEL, PACKET_OWNER_ONLY_NOTE, PACKET_REVOKE_NOTE, PACKET_SHARE_NOTE, PACKET_VISIBILITY_NOTE,
  buildPacketRequest, checksFromScope, ownsPatientProfile, packetPillLabel, packetShareRows, type PacketChecks,
} from '../../utils/consultMeta';

type Props = NativeStackScreenProps<AppStackParamList, 'ConsultPrepare'>;

/** Chuẩn bị buổi tư vấn (prototype HM-SCR-59 + popup HM-POP-19 chia sẻ và thu hồi packet). */
export function ConsultPrepareScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { bookingId } = route.params;
  const loader = useCallback(async () => {
    const [booking, packet, session] = await Promise.all([bookingService.getBooking(bookingId), consultService.getPacket(bookingId), consultService.getSession(bookingId)]);
    return { booking, packet, session };
  }, [bookingId]);
  const { status, data, error, reload } = useFocusResource(loader, { mapError: (e) => toConsultErrorMessage(e) });
  const profiles = useAuthStore((s) => s.currentUser?.profiles ?? []);
  const reports = useReportStore((s) => s.reports);
  useEffect(() => void useReportStore.getState().load(), []);

  const [local, setLocal] = useState<PacketChecks | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [asking, setAsking] = useState<'share' | 'revoke' | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const keyRef = useRef<{ sig: string; key: string } | null>(null);

  const { booking: b, packet: p, session: s } = data ?? {};
  const readyReportIds = reports.filter((r) => r.status === 'READY' && (!b?.patient_profile_id || r.profileId === b.patient_profile_id)).map((r) => r.id);
  const checks = local ?? (p?.shared ? checksFromScope(p.scope) : DEFAULT_PACKET_CHECKS);
  const owner = ownsPatientProfile(profiles, b?.patient_profile_id);
  const canShare = !!b && b.status === 'CONFIRMED' && s?.status !== 'ENDED';
  const request = buildPacketRequest(checks, readyReportIds);

  const onReview = () => {
    if ('error' in request) return setFormError(request.error);
    setFormError(null);
    setActionError(null);
    setAsking('share');
  };

  // Cùng ý định (lịch, phiên bản packet, phạm vi) dùng lại cùng khóa: gửi lại sau lỗi mạng không tạo hai phiên bản.
  const run = async (kind: 'share' | 'revoke') => {
    if (!p || busy || (kind === 'share' && 'error' in request)) return;
    const sig = kind === 'share' && !('error' in request) ? [kind, bookingId, p.version, request.scope.join(), request.report_ids.join()].join('|') : [kind, bookingId, p.version].join('|');
    if (!keyRef.current || keyRef.current.sig !== sig) keyRef.current = { sig, key: createIdempotencyKey() };
    setBusy(true);
    setActionError(null);
    try {
      if (kind === 'share' && !('error' in request)) await consultService.sharePacket(bookingId, { ...request, expected_version: p.version }, keyRef.current.key);
      else await consultService.revokePacket(bookingId, { expected_version: p.version }, keyRef.current.key);
      setAsking(null);
      setLocal(null);
      await reload();
    } catch (e) {
      setAsking(null);
      setActionError(toConsultErrorMessage(e, true));
      if (e instanceof ApiError && !e.isClientError) {
        keyRef.current = null; // lỗi đã rõ: lần sau là ý định mới
        void reload();
      }
    } finally {
      setBusy(false);
    }
  };

  const toggle = (k: keyof PacketChecks) => (v: boolean) => {
    setLocal({ ...checks, [k]: v });
    setFormError(null);
  };

  return (
    <ScreenContainer tab="Today" title="Chuẩn bị buổi tư vấn" onBack={() => navigation.goBack()}>
      {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {b && p && s ? (
        <>
          <Card>
            <Text style={styles.heading}>{tr('Dữ liệu cho buổi tư vấn')}</Text>
            <StatusPill label={packetPillLabel(p)} tone={p.shared ? 'success' : 'warn'} />
            {!owner ? <NoteText>{tr(PACKET_OWNER_ONLY_NOTE)}</NoteText> : null}
            {owner && !canShare && !p.shared ? <NoteText>{tr(b.status !== 'CONFIRMED' ? NEED_CONFIRMED_NOTE : 'Buổi tư vấn đã kết thúc nên không chia sẻ thêm được.')}</NoteText> : null}
            {owner && canShare ? (
              <>
                <CheckboxRow label={PACKET_CHECK_LABEL.MEDICINE} checked={checks.MEDICINE} onChange={toggle('MEDICINE')} />
                <CheckboxRow label={PACKET_CHECK_LABEL.HEALTH} checked={checks.HEALTH} onChange={toggle('HEALTH')} />
                {readyReportIds.length > 0 ? <CheckboxRow label={PACKET_CHECK_LABEL.REPORT} checked={checks.REPORT} onChange={toggle('REPORT')} /> : <NoteText>{tr(NO_READY_REPORT_NOTE)}</NoteText>}
                {formError ? <Text style={styles.error}>{tr(formError)}</Text> : null}
              </>
            ) : null}
            <AuthErrorState message={actionError} />
            {owner && canShare ? <GradientButton title="Xem lại phạm vi chia sẻ" onPress={onReview} /> : null}
            {owner && p.shared ? <PrimaryButton title="Thu hồi quyền xem packet" variant="ghost" onPress={() => { setActionError(null); setAsking('revoke'); }} /> : null}
            <NoteText>{tr(PACKET_VISIBILITY_NOTE)}</NoteText>
          </Card>
          <Card>
            <Text style={styles.heading}>{tr('Kiểm tra trước khi tham gia')}</Text>
            <SummaryList rows={bookingRows(b)} />
            {s.status === 'ENDED' ? <GradientButton title="Xem kết quả buổi tư vấn" onPress={() => navigation.navigate('ConsultAfter', { bookingId })} /> : null}
            {s.status === 'CONNECTED' || s.status === 'INTERRUPTED' ? <GradientButton title="Nối lại buổi tư vấn" onPress={() => navigation.navigate('ConsultCall', { bookingId })} /> : null}
            {s.status === 'WAITING' && b.status === 'CONFIRMED' ? <GradientButton title="Kiểm tra micro và camera" onPress={() => navigation.navigate('ConsultDevice', { bookingId })} /> : null}
            {s.status === 'WAITING' && b.status !== 'CONFIRMED' ? <NoteText>{tr(NEED_CONFIRMED_NOTE)}</NoteText> : null}
          </Card>
        </>
      ) : null}

      <ConfirmDialog
        visible={asking === 'share'}
        title="Chia sẻ cho buổi tư vấn này?"
        onRequestClose={() => setAsking(null)}
        actions={[
          { title: 'Xác nhận chia sẻ', variant: 'primary', loading: busy, onPress: () => void run('share') },
          { title: 'Quay lại lựa chọn', variant: 'secondary', onPress: () => setAsking(null) },
        ]}
      >
        {b && !('error' in request) ? <SummaryList rows={packetShareRows(b.doctor_name, request.scope)} /> : null}
        <NoteText>{tr(PACKET_SHARE_NOTE)}</NoteText>
      </ConfirmDialog>
      <ConfirmDialog
        visible={asking === 'revoke'}
        title="Thu hồi quyền xem packet?"
        onRequestClose={() => setAsking(null)}
        actions={[
          { title: 'Xác nhận thu hồi', variant: 'danger', loading: busy, onPress: () => void run('revoke') },
          { title: 'Giữ chia sẻ', variant: 'secondary', onPress: () => setAsking(null) },
        ]}
      >
        <NoteText>{tr(PACKET_REVOKE_NOTE)}</NoteText>
      </ConfirmDialog>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
