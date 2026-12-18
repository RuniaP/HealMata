import { useTranslation } from '../../../../i18n/language';
import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ConfirmDialog, GradientButton, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { ReportBody } from '../../components';
import { useSavedReport } from '../../hooks';
import { useReportStore } from '../../stores';
import { R, periodLabel, rangeLabel } from '../../utils/reportText';

type Props = NativeStackScreenProps<AppStackParamList, 'ReportDetail'>;

/** Báo cáo (prototype HM-SCR-33): đang xử lý, sẵn sàng (nội dung đầy đủ), hoặc lỗi. */
export function ReportDetailScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { reportId } = route.params;
  const { status, data: report, error, reload } = useSavedReport(reportId);
  const remove = useReportStore((s) => s.remove);
  const [deleting, setDeleting] = useState(false);

  return (
    <ScreenContainer tab="Health" title="Báo cáo" onBack={() => navigation.goBack()}>
      {status === 'loading' && !report ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !report ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Quay lại danh sách" variant="secondary" onPress={() => navigation.navigate('ReportList')} />
        </Card>
      ) : null}
      {report ? (
        <>
          <Card>
            <Text style={styles.heading}>{tr(`${R.title} · ${report.id}`)}</Text>
            <Text style={styles.text}>{tr(`${periodLabel(report.scope.days)} · ${rangeLabel(report.scope)}`)}</Text>
            <NoteText>{tr(report.ai || report.analyzer === 'server' ? 'Phân tích trên máy chủ' : R.mockLabel)}. {tr(R.snapshotNote)}</NoteText>
            {report.status === 'PROCESSING' ? <PrimaryButton title="Kiểm tra tiến độ" variant="secondary" onPress={() => void reload()} /> : null}
            {report.status === 'FAILED' ? (
              <>
                <Text style={styles.error}>{tr(report.error)}</Text>
                <PrimaryButton title="Tạo lại" variant="secondary" onPress={() => navigation.navigate('ReportPrepare', { days: report.scope.days })} />
              </>
            ) : null}
          </Card>
          {report.status === 'READY' ? (
            <>
              <ReportBody report={report} footer={<PrimaryButton title="Mở ghi nhận nguồn" variant="secondary" onPress={() => navigation.navigate('MainTabs', { screen: 'Health' })} />} />
              <GradientButton title="Xem lại tệp trước khi chia sẻ" onPress={() => navigation.navigate('ReportShare', { reportId })} />
            </>
          ) : null}
          <PrimaryButton title="Xóa báo cáo" variant="ghost" onPress={() => setDeleting(true)} />
        </>
      ) : null}

      <ConfirmDialog
        visible={deleting}
        title="Xóa báo cáo?"
        message="Báo cáo đã lưu sẽ bị xóa khỏi thiết bị này. Dữ liệu sức khỏe nguồn không bị ảnh hưởng. Bản đã chia sẻ ra ngoài app do bạn quản lý."
        onRequestClose={() => setDeleting(false)}
        actions={[
          {
            title: 'Xóa báo cáo',
            variant: 'danger',
            onPress: async () => {
              setDeleting(false);
              await remove(reportId);
              navigation.navigate('ReportList');
            },
          },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setDeleting(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary },
  text: { ...typography.lead, color: colors.textSecondary, marginVertical: spacing.xs ?? 4 },
  error: { ...typography.fieldError, color: colors.error, marginVertical: spacing.smMd },
});
