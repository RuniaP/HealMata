import React, { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, HelpHeaderButton, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { formatDateInZone, formatTimeInZone } from '../../../../utils/dateTime';
import { useActiveProfile, useSubjectAccess } from '../../../auth';
import { ProfileSwitchBar } from '../../../profile';
import { healthService } from '../../services';
import { answerSummaryRows, recordTitle, recordValueText, sourceLabel, toHealthErrorMessage } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'HealthDetail'>;

/** Chi tiết và nguồn (prototype HM-SCR-29). Số đo có thể hiệu chỉnh; lượt AI hỏi đáp hiện các câu trả lời. */
export function HealthDetailScreen({ navigation, route }: Props) {
  const { recordId } = route.params;
  const profile = useActiveProfile();
  const access = useSubjectAccess();
  const profileId = profile?.profileId ?? null;
  const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';
  const loader = useCallback(() => healthService.getRecord(profileId as string, recordId), [profileId, recordId]);
  const { status, data: r, error, reload } = useFocusResource(loader, { enabled: !!profileId, mapError: toHealthErrorMessage });
  const answered = r?.answers ? Object.values(r.answers).filter((v) => v !== null && v !== undefined).length : 0;
  const previous = r && r.revisions.length > 0 ? r.revisions[r.revisions.length - 1] : null;
  const toHistory = () => navigation.navigate('MainTabs', { screen: 'Health' });

  return (
    <ScreenContainer tab="Health" title="Chi tiết và nguồn" onBack={() => navigation.goBack()} headerRight={<HelpHeaderButton />}>
      <ProfileSwitchBar />
      {status === 'loading' && !r ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !r ? (
        <Card>
          <Text style={styles.error}>{error}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {r ? (
        <>
          <Card>
            <Text style={styles.title}>{r.kind === 'CHECKIN' ? 'AI hỏi thăm sức khỏe' : recordTitle(r)}</Text>
            {r.kind === 'CHECKIN' ? <StatusPill label={`Đã trả lời ${answered} câu`} tone="success" /> : <StatusPill label={`Phiên bản ${r.version}`} tone="success" />}
            <SummaryList
              rows={
                r.kind === 'CHECKIN'
                  ? [
                      ['Mã nguồn', r.record_id],
                      ['Ngày · giờ', `${formatDateInZone(r.measured_at, tz)} · ${formatTimeInZone(r.measured_at, tz)}`],
                      ['Nguồn', sourceLabel(r.source)],
                    ]
                  : [
                      ['Giá trị', recordValueText(r)],
                      ['Thời điểm', `${formatTimeInZone(r.measured_at, tz)} · ${formatDateInZone(r.measured_at, tz)}`],
                      ['Nguồn', sourceLabel(r.source)],
                      ['Tác giả', r.actor_name],
                      ['Phiên bản', `v${r.version}`],
                    ]
              }
            />
            {r.kind === 'CHECKIN' && r.answers ? <SummaryList rows={answerSummaryRows(r.answers)} /> : null}
            {previous ? <NoteText>{`Bản trước: ${previous.value} ${r.unit} · Lý do: ${previous.reason ?? '—'}`}</NoteText> : null}
            {r.kind === 'MEASUREMENT' && access.canAmendHealth ? (
              <PrimaryButton title="Hiệu chỉnh dữ liệu" variant="secondary" onPress={() => navigation.navigate('HealthAmend', { recordId: r.record_id })} />
            ) : null}
          </Card>
          <PrimaryButton title="Lịch sử" variant="ghost" onPress={toHistory} />
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
