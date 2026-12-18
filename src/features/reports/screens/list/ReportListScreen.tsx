import { useTranslation } from '../../../../i18n/language';
import React, { useCallback } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, MenuRow, NoteText, PrimaryButton, ScreenContainer, StatusPill } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { formatDateInZone, formatTimeInZone } from '../../../../utils/dateTime';
import { useActiveProfile } from '../../../auth';
import { useReportStore } from '../../stores';
import { periodLabel } from '../../utils/reportText';

type Props = NativeStackScreenProps<AppStackParamList, 'ReportList'>;
const STATUS_LABEL = { PROCESSING: 'Đang xử lý', READY: 'Sẵn sàng', FAILED: 'Chưa tạo được' } as const;

/** Báo cáo đã lưu (prototype HM-SCR-32): các báo cáo của hồ sơ đang xem, mới nhất trước. */
export function ReportListScreen({ navigation }: Props) {
  const tr = useTranslation();
  const profile = useActiveProfile();
  const { reports, loaded, error, load } = useReportStore();
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  const items = reports.filter((r) => r.profileId === profile?.profileId);
  const processing = items.some((r) => r.status === 'PROCESSING');

  return (
    <ScreenContainer tab="Health" title="Báo cáo đã lưu" onBack={() => navigation.goBack()}>
      <GradientButton title="Tạo báo cáo mới" onPress={() => navigation.navigate('ReportPrepare', {})} />
      {loaded && items.length === 0 ? (
        <Card>
          <NoteText>{tr('Chưa có báo cáo nào cho hồ sơ này.')}</NoteText>
        </Card>
      ) : null}
      {error ? <Text style={styles.error}>{tr(error)}</Text> : null}
      {items.map((r) => (
        <Card key={r.id} style={styles.item}>
          <MenuRow
            icon="document-text-outline"
            title={r.id}
            subtitle={tr(`${periodLabel(r.scope.days)} · ${formatDateInZone(r.createdAt, r.timezone)} · ${formatTimeInZone(r.createdAt, r.timezone)}`)}
            trailing={<StatusPill label={STATUS_LABEL[r.status]} tone={r.status === 'READY' ? 'success' : 'warn'} />}
            onPress={() => navigation.navigate('ReportDetail', { reportId: r.id })}
            isLast
          />
        </Card>
      ))}
      {processing ? <PrimaryButton title="Kiểm tra tiến độ" variant="secondary" onPress={() => void load()} /> : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  item: { padding: 0, overflow: 'hidden' },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
