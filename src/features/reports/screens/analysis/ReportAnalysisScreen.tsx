import { useTranslation } from '../../../../i18n/language';
import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ChoiceChips, GradientButton, NoteText, PrimaryButton, ScreenContainer, StatusPill } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useReportPreview } from '../../hooks';
import { DEFAULT_PERIOD, REPORT_PERIODS } from '../../utils/reportPeriods';
import { R, coverageLabel, overviewText, periodLabel } from '../../utils/reportText';

type Props = NativeStackScreenProps<AppStackParamList, 'ReportAnalysis'>;

/** Phân tích & báo cáo (prototype HM-SCR-31): chọn kỳ, xem độ phủ dữ liệu, xem trước, tạo báo cáo. */
export function ReportAnalysisScreen({ navigation }: Props) {
  const tr = useTranslation();
  const [days, setDays] = useState<number>(DEFAULT_PERIOD);
  const { status, data, error, reload } = useReportPreview(days);
  const a = data?.analysis ?? null;

  return (
    <ScreenContainer tab="Health" title="Phân tích & báo cáo" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.heading}>{tr('Phân tích theo thời gian')}</Text>
        <ChoiceChips label="Kỳ phân tích" options={REPORT_PERIODS.map((d) => ({ value: String(d), label: periodLabel(d) }))} value={String(days)} onChange={(v) => setDays(Number(v))} />
        {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
        {status === 'error' && !data ? (
          <>
            <Text style={styles.error}>{tr(error)}</Text>
            <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
          </>
        ) : null}
        {a ? (
          <>
            <StatusPill label={coverageLabel(a.covered, a.range.days)} tone={a.covered > 0 ? 'success' : 'warn'} />
            {a.covered > 0 ? <Text style={styles.text}>{tr(overviewText(a.range.days, a.records, a.covered))}</Text> : <NoteText>{tr(R.noData)}</NoteText>}
            <NoteText>{tr(R.mockLabel)}</NoteText>
          </>
        ) : null}
        <PrimaryButton title="Xem trước báo cáo" variant="secondary" onPress={() => navigation.navigate('ReportPreview', { days })} />
        <GradientButton title="Tạo báo cáo" onPress={() => navigation.navigate('ReportPrepare', { days })} />
        <PrimaryButton title="Báo cáo đã lưu" variant="secondary" onPress={() => navigation.navigate('ReportList')} />
        <PrimaryButton title="Mở ghi nhận nguồn" variant="ghost" onPress={() => navigation.navigate('MainTabs', { screen: 'Health' })} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  text: { ...typography.lead, color: colors.textPrimary, marginVertical: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
