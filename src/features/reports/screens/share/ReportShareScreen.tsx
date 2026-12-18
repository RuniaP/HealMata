import { useTranslation } from '../../../../i18n/language';
import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useSavedReport } from '../../hooks';
import { shareReportText } from '../../services/reportShare';
import { buildReportText } from '../../utils/reportShare';
import { R, periodLabel, rangeLabel } from '../../utils/reportText';

type Props = NativeStackScreenProps<AppStackParamList, 'ReportShare'>;

/** Xem lại trước khi chia sẻ (prototype HM-SCR-33 · share): tải bản báo cáo đầy đủ ra ngoài app. */
export function ReportShareScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { reportId } = route.params;
  const { data: report, status, error } = useSavedReport(reportId);
  const [message, setMessage] = useState<string | null>(null);

  const onShare = async () => {
    if (!report || report.status !== 'READY') return;
    setMessage(null);
    try {
      await shareReportText(`HealMata-bao-cao-${report.id}`, buildReportText(report));
    } catch {
      setMessage('Chưa chia sẻ được báo cáo. Hãy thử lại.');
    }
  };

  return (
    <ScreenContainer tab="Health" title="Chia sẻ báo cáo" onBack={() => navigation.goBack()}>
      <Card>
        {report ? (
          <>
            <Text style={styles.heading}>{tr('Xem lại tệp trước khi chia sẻ')}</Text>
            <SummaryList rows={[['Mã báo cáo', report.id], ['Kỳ', `${periodLabel(report.scope.days)} · ${rangeLabel(report.scope)}`], ['Chủ dữ liệu', report.ownerName]]} />
            <NoteText>{tr(`${tr(R.snapshotNote)} Bản tải ra ngoài app do bạn quản lý: người nhận có thể xem toàn bộ nội dung.`)}</NoteText>
            {message ? <NoteText>{tr(message)}</NoteText> : null}
            <GradientButton title="Tải báo cáo đầy đủ" onPress={() => void onShare()} />
          </>
        ) : (
          <NoteText>{tr(status === 'error' ? error : 'Đang tải báo cáo...')}</NoteText>
        )}
        <PrimaryButton title="Về báo cáo" variant="ghost" onPress={() => navigation.goBack()} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
