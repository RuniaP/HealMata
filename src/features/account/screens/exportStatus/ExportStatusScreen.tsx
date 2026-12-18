import { useTranslation } from '../../../../i18n/language';
import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { formatDateInZone, formatTimeInZone } from '../../../../utils/dateTime';
import { useActiveProfile } from '../../../auth';
import { useExportStore } from '../../stores';
import { exportTypeLabel } from '../../types';

type Props = NativeStackScreenProps<AppStackParamList, 'ExportStatus'>;

/** Tệp dữ liệu của bạn (prototype HM-SCR-22 · s22-status): theo dõi việc tạo tệp rồi tải về. */
export function ExportStatusScreen({ navigation }: Props) {
  const tr = useTranslation();
  const job = useExportStore((s) => s.job);
  const { retry, download } = useExportStore.getState();
  const profile = useActiveProfile();
  const [message, setMessage] = useState<string | null>(null);
  const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';

  if (!job) {
    return (
      <ScreenContainer tab="Account" title="Tệp dữ liệu của bạn" onBack={() => navigation.goBack()}>
        <Card>
          <NoteText>{tr('Hãy tạo yêu cầu xuất dữ liệu trước.')}</NoteText>
          <PrimaryButton title="Tạo yêu cầu xuất dữ liệu" onPress={() => navigation.navigate('ExportData')} />
        </Card>
      </ScreenContainer>
    );
  }

  const onDownload = async () => {
    setMessage(null);
    const r = await download();
    if (r === 'denied') setMessage('Chỉ chủ hồ sơ đang đăng nhập mới tải được dữ liệu này.');
    else if (r === 'error') setMessage('Chưa tải được tệp. Hãy thử lại.');
  };

  const heading = job.status === 'READY' ? 'Tệp đã sẵn sàng' : job.status === 'FAILED' ? 'Chưa tạo được tệp' : 'Đang tạo tệp';
  return (
    <ScreenContainer tab="Account" title="Tệp dữ liệu của bạn" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.heading}>{tr(heading)}</Text>
        <SummaryList
          rows={[
            ['Yêu cầu', job.id],
            ['Phạm vi', `${exportTypeLabel(job.scope.type)} · ${job.scope.from} → ${job.scope.to}`],
            ['Dữ liệu tại mốc', `${formatDateInZone(job.cutoff, tz)} · ${formatTimeInZone(job.cutoff, tz)}`],
            ['Định dạng', 'JSON'],
          ]}
        />
        {job.status === 'FAILED' ? <NoteText>{tr(job.error)}</NoteText> : null}
        {message ? <NoteText>{tr(message)}</NoteText> : null}
        {job.status === 'READY' ? <GradientButton title="Tải dữ liệu" onPress={() => void onDownload()} /> : null}
        {job.status === 'FAILED' ? <GradientButton title="Thử lại" onPress={() => void retry()} /> : null}
        {job.status === 'PROCESSING' ? <NoteText>{tr('Đang gom dữ liệu tại mốc đã chọn. Màn hình sẽ tự cập nhật khi tệp sẵn sàng.')}</NoteText> : null}
        <PrimaryButton title="Tạo yêu cầu khác" variant="ghost" onPress={() => navigation.navigate('ExportData')} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
