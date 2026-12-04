import React, { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Alert } from 'react-native';
import { Card, ChoiceChips, HelpHeaderButton, MenuRow, NoteText, PrimaryButton, ScreenContainer, StatusPill } from '../../../../components';
import { ProfileSwitchBar } from '../../../profile';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { addDays, todayDateString } from '../../../../utils/dateTime';
import { useActiveProfile } from '../../../auth';
import { WeekChart } from '../../components';
import { healthService } from '../../services';
import type { HealthMetric } from '../../types';
import { METRICS, buildWeekSeries, countGapDays, countObservations, metricMeta, toHealthErrorMessage } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'HealthChart'>;

/** Biểu đồ sức khỏe cơ bản (prototype HM-SCR-30): 7 ngày gần nhất, khoảng trống giữ nguyên, bảng nguồn dữ liệu. */
export function HealthChartScreen({ navigation }: Props) {
  const profile = useActiveProfile();
  const profileId = profile?.profileId ?? null;
  const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';
  const [metric, setMetric] = useState<HealthMetric>('BLOOD_PRESSURE');
  const loader = useCallback(() => {
    const to = todayDateString();
    return healthService.listRecords(profileId as string, addDays(to, -6), to);
  }, [profileId]);
  const { status, data, error, reload } = useFocusResource(loader, { enabled: !!profileId, mapError: toHealthErrorMessage });

  const meta = metricMeta(metric);
  const showNoData = () => Alert.alert('Chưa có dữ liệu', `Chưa có số đo ${meta.label.toLowerCase()} trong 7 ngày gần đây.`);
  const records = data?.items ?? [];
  const series = buildWeekSeries(records, metric, todayDateString(), tz);
  const observed = records.filter((r) => r.kind === 'MEASUREMENT' && r.metric === metric).sort((a, b) => b.measured_at.localeCompare(a.measured_at));

  return (
    <ScreenContainer tab="Health" title="Biểu đồ cơ bản" onBack={() => navigation.goBack()} headerRight={<HelpHeaderButton />}>
      <ProfileSwitchBar />
      <ChoiceChips label="Chỉ số" options={METRICS.map((m) => ({ value: m.value, label: m.label }))} value={metric} onChange={setMetric} />
      {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{error}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {data ? (
        <>
          <Card>
            <Text style={styles.title}>{meta.label} · Tuần này</Text>
            <StatusPill label={`${countObservations(series)} quan sát · ${countGapDays(series)} ngày chưa có dữ liệu`} tone="success" />
            <WeekChart days={series} unit={meta.unit} seriesNames={metric === 'BLOOD_PRESSURE' ? ['Tâm thu', 'Tâm trương'] : [meta.label]} />
            <NoteText>Các khoảng trống giữ nguyên ý nghĩa thiếu dữ liệu.</NoteText>
          </Card>
          <Card style={styles.list}>
            <MenuRow icon="analytics-outline" title="Phân tích nhiều kỳ và báo cáo" subtitle="3, 7, 30, 60 hoặc 90 ngày" onPress={() => navigation.navigate('ReportAnalysis')} />
            <MenuRow
              icon="document-text-outline"
              title="Xem bảng và nguồn"
              subtitle={`Đơn vị ${meta.unit} · Theo ngày chăm sóc`}
              onPress={() => (observed[0] ? navigation.navigate('HealthDetail', { recordId: observed[0].record_id }) : showNoData())}
              isLast
            />
          </Card>
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  heading: { ...typography.title, color: colors.textPrimary, marginVertical: spacing.smMd },
  list: { padding: 0, overflow: 'hidden' },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
