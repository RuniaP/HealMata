import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ChoiceChips, GradientButton, NoteText, PlotChart, PrimaryButton, ScreenContainer, SummaryList, type PlotSeries } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { addDays, dateInZone, formatTimeInZone, todayDateString } from '../../../../utils/dateTime';
import { useActiveProfile } from '../../../auth';
import { healthService } from '../../services';
import type { HealthMetric } from '../../types';
import { METRICS, metricMeta, toHealthErrorMessage } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'HealthChart'>;

const PERIODS = [{ value: '7', label: 'Tuần' }, { value: '30', label: 'Tháng' }];
const RANGE: Record<HealthMetric, [number, number]> = { BLOOD_PRESSURE: [40, 150], HEART_RATE: [40, 140], WEIGHT: [30, 120], TEMPERATURE: [35, 40] };
const parse = (value: string) => value.replace(/,/g, '.').split('/').map((s) => parseFloat(s.trim())).filter(Number.isFinite);

/** Biểu đồ sức khỏe (prototype HM-SCR-30): số đo trong kỳ, chấm theo thời điểm, bảng ngày/giờ. Có chọn chỉ số và kỳ. */
export function HealthChartScreen({ navigation }: Props) {
  const tr = useTranslation();
  const profile = useActiveProfile();
  const profileId = profile?.profileId ?? null;
  const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';
  const [metric, setMetric] = useState<HealthMetric>('BLOOD_PRESSURE');
  const [period, setPeriod] = useState('7');
  const days = Number(period);
  const to = todayDateString();
  const from = addDays(to, -(days - 1));
  const loader = useCallback(() => healthService.listRecords(profileId as string, from, to), [profileId, from, to]);
  const { status, data, error, reload } = useFocusResource(loader, { enabled: !!profileId, mapError: toHealthErrorMessage });

  const meta = metricMeta(metric);
  const rows = (data?.items ?? []).filter((r) => r.kind === 'MEASUREMENT' && r.metric === metric).sort((a, b) => a.measured_at.localeCompare(b.measured_at));
  const start = new Date(`${from}T00:00:00`).getTime();
  const span = days * 86400000;
  const at = (iso: string) => Math.min(1, Math.max(0, (new Date(iso).getTime() - start) / span));
  const vals = rows.map((r) => ({ x: at(r.measured_at), v: parse(r.value) }));
  const all = vals.flatMap((p) => p.v);
  const [lo0, hi0] = RANGE[metric];
  const lo = Math.min(lo0, all.length ? Math.floor(Math.min(...all)) : lo0);
  const hi = Math.max(hi0, all.length ? Math.ceil(Math.max(...all)) : hi0);
  const series: PlotSeries[] = [{ points: vals.filter((p) => p.v[0] != null).map((p) => ({ x: p.x, y: p.v[0] })) }];
  if (metric === 'BLOOD_PRESSURE') series.push({ hollow: true, points: vals.filter((p) => p.v[1] != null).map((p) => ({ x: p.x, y: p.v[1] })) });

  return (
    <ScreenContainer tab="Health" title="Biểu đồ sức khỏe" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.title}>{tr('Số đo trong kỳ')}</Text>
        <ChoiceChips label="Chỉ số" options={METRICS.map((m) => ({ value: m.value, label: m.label }))} value={metric} onChange={setMetric} />
        <ChoiceChips label="Kỳ đang xem" options={PERIODS} value={period} onChange={setPeriod} />
        {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
        {status === 'error' && !data ? (
          <>
            <Text style={styles.error}>{tr(error)}</Text>
            <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
          </>
        ) : null}
        {data ? (
          <>
            <SummaryList rows={[['Từ ngày', from], ['Đến ngày', to], ['Số bản ghi', String(rows.length)]]} />
            <View style={styles.chart}>
              <PlotChart series={series} yMin={lo} yMax={hi} ticks={[lo, Math.round((lo + hi) / 2), hi]} xLabels={[from.slice(5), to.slice(5)]} unit={meta.unit} />
            </View>
            <NoteText>
              {metric === 'BLOOD_PRESSURE' ? tr('Dấu xanh: thành phần thứ nhất. Dấu nâu: thành phần thứ hai.') + ' ' : ''}{tr('Ngày không có bản ghi được giữ trống; không bù bằng 0.')}
            </NoteText>
            <View style={[styles.tr, styles.th]}>
              <Text style={[styles.cell, styles.head]}>{tr('Ngày / Giờ')}</Text>
              <Text style={[styles.cell, styles.head]}>{tr(meta.label)}</Text>
            </View>
            {rows.length === 0 ? <Text style={styles.empty}>{tr(`Chưa có số đo ${tr(meta.label).toLowerCase()} trong kỳ này.`)}</Text> : null}
            {[...rows].reverse().map((r) => (
              <View key={r.record_id} style={styles.tr}>
                <Text style={styles.cell}>{`${dateInZone(r.measured_at, tz)}\n${formatTimeInZone(r.measured_at, tz)}`}</Text>
                <Pressable style={styles.cellBox} onPress={() => navigation.navigate('HealthDetail', { recordId: r.record_id })}>
                  <Text style={styles.link}>{`${r.value} ${meta.unit}`}</Text>
                </Pressable>
              </View>
            ))}
          </>
        ) : null}
      </Card>
      <GradientButton title="Phân tích nhiều kỳ và báo cáo" onPress={() => navigation.navigate('ReportAnalysis')} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  chart: { marginVertical: spacing.md },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.smMd - 2, borderBottomWidth: 1, borderBottomColor: colors.divider },
  th: { marginTop: spacing.sm },
  cell: { flex: 1, ...typography.label, color: colors.textPrimary },
  cellBox: { flex: 1, alignItems: 'flex-start' },
  head: { color: colors.textSecondary },
  link: { ...typography.label, color: colors.primaryDark, textDecorationLine: 'underline' },
  empty: { ...typography.label, color: colors.textSecondary, paddingVertical: spacing.smMd },
});
