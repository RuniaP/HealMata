import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, HelpHeaderButton, MenuRow, NoteText, PrimaryButton, ScreenContainer, SectionHeading } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList, MainTabParamList } from '../../../../types';
import { addDays, formatDateInZone, formatTimeInZone, todayDateString } from '../../../../utils/dateTime';
import { useActiveProfile, useSubjectAccess } from '../../../auth';
import { useCheckinSession } from '../../hooks';
import { healthService } from '../../services';
import type { HealthRecordDto } from '../../types';
import { CHECKIN_QUESTIONS, answerLabel, recordTitle, toHealthErrorMessage } from '../../utils';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Health'>,
  NativeStackScreenProps<AppStackParamList>
>;

const HISTORY_DAYS = 180;
const COLLAPSED_COUNT = 8;

/** Dòng phụ của một bản ghi: AI hỏi đáp hiện cảm nhận, số đo hiện giá trị và đơn vị. */
const detailLine = (r: HealthRecordDto) =>
  r.kind === 'CHECKIN' ? answerLabel(CHECKIN_QUESTIONS[0], r.answers?.feeling) : `${r.value} ${r.unit}`;

/** Lịch sử sức khỏe (prototype HM-SCR-14, v1.3): bắt đầu hỏi đáp, nhập số đo, danh sách ghi nhận, biểu đồ cơ bản. */
export function HealthScreen({ navigation }: Props) {
  const tr = useTranslation();
  const profile = useActiveProfile();
  const access = useSubjectAccess();
  const profileId = profile?.profileId ?? null;
  const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';
  const { start } = useCheckinSession();
  const [showAll, setShowAll] = useState(false);
  const loader = useCallback(() => {
    const to = todayDateString();
    return healthService.listRecords(profileId as string, addDays(to, -(HISTORY_DAYS - 1)), to);
  }, [profileId]);
  const { status, data, error, reload } = useFocusResource(loader, { enabled: !!profileId, mapError: toHealthErrorMessage });
  const items = data?.items ?? [];
  const visible = showAll ? items : items.slice(0, COLLAPSED_COUNT);

  const onStartCheckin = () => {
    start(); // tiếp tục nháp đang dở hoặc tạo lượt mới
    navigation.navigate('HealthCheckin');
  };

  return (
    <ScreenContainer edges={['top']} title="Lịch sử sức khỏe" headerRight={<HelpHeaderButton />}>
      {access.canWriteHealth ? (
        <>
          <GradientButton title="Bắt đầu hỏi đáp" onPress={onStartCheckin} />
          <PrimaryButton title="Nhập số đo đã có" variant="secondary" onPress={() => navigation.navigate('HealthMeasure')} style={styles.second} />
        </>
      ) : (
        <NoteText>{tr('Bạn có quyền xem; chưa được cấp quyền nhập hộ.')}</NoteText>
      )}

      <SectionHeading title="Lịch sử" />
      {status === 'loading' && !data ? (
        <Card>
          <ActivityIndicator color={colors.primary} />
        </Card>
      ) : status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : items.length === 0 ? (
        <NoteText>{tr('Chưa có ghi nhận nào. Bấm "Bắt đầu hỏi đáp" hoặc "Nhập số đo đã có" để bắt đầu.')}</NoteText>
      ) : (
        <>
          <Card style={styles.list}>
            {visible.map((r, i) => (
              <MenuRow
                key={r.record_id}
                icon="heart-outline"
                title={tr(recordTitle(r))}
                subtitle={tr(`${formatDateInZone(r.measured_at, tz)} · ${formatTimeInZone(r.measured_at, tz)}\n${detailLine(r)}`)}
                onPress={() => navigation.navigate('HealthDetail', { recordId: r.record_id })}
                isLast={i === visible.length - 1}
              />
            ))}
          </Card>
          {items.length > COLLAPSED_COUNT ? (
            <PrimaryButton title={showAll ? 'Thu gọn' : `Xem tất cả (${items.length})`} variant="ghost" onPress={() => setShowAll((v) => !v)} />
          ) : null}
        </>
      )}
      <GradientButton title="Phân tích & báo cáo AI" onPress={() => navigation.navigate('ReportAnalysis')} />
      <PrimaryButton
        title="Xem biểu đồ cơ bản"
        variant="secondary"
        onPress={() => navigation.navigate('HealthChart')}
        style={styles.chart}
      />
      </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  second: { marginTop: spacing.sm },
  list: { padding: 0, overflow: 'hidden' },
  chart: { marginTop: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
  
});
