import { useTranslation } from '../../../../i18n/language';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { ReportBody } from '../../components';
import { useReportPreview } from '../../hooks';
import { R, periodLabel, rangeLabel } from '../../utils/reportText';

type Props = NativeStackScreenProps<AppStackParamList, 'ReportPreview'>;

/** Xem trước báo cáo (prototype HM-SCR-31 · bản xem trước): nội dung báo cáo cho kỳ đã chọn, chưa lưu. */
export function ReportPreviewScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const days = route.params.days;
  const { status, data, error, reload } = useReportPreview(days);
  const a = data?.analysis ?? null;
  return (
    <ScreenContainer tab="Health" title="Xem trước báo cáo" onBack={() => navigation.goBack()}>
      {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {a ? (
        <>
          <Card>
            <Text style={styles.heading}>{tr(R.title)}</Text>
            <Text style={styles.text}>{tr(`${periodLabel(a.range.days)} · ${rangeLabel(a.range)}`)}</Text>
            <NoteText>{tr(R.mockLabel)} {tr('· Bản xem trước, chưa lưu.')}</NoteText>
          </Card>
          <ReportBody report={{ analysis: a, previous: data?.previous ?? null, medicine: null }} preview />
          <GradientButton title="Tạo báo cáo từ kỳ này" onPress={() => navigation.navigate('ReportPrepare', { days })} />
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary },
  text: { ...typography.lead, color: colors.textSecondary, marginVertical: spacing.xs ?? 4 },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
