import { useTranslation } from '../../../../i18n/language';
import React, { useCallback } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { useReminderStore } from '../../stores';

type Props = NativeStackScreenProps<AppStackParamList, 'ReminderPlan'>;

/** Kết quả đặt nhắc (prototype HM-SCR-18 · s18-plan): lời nhắc kế tiếp, thiết bị nhận và việc mở lần dùng từ thông báo. */
export function ReminderPlanScreen({ navigation }: Props) {
  const tr = useTranslation();
  const { status, busy, error, load, update } = useReminderStore();
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const plan = status?.plan ?? null;
  const next = plan?.next[0] ?? null;
  const ready = !!status?.enabled && status.permission === 'granted';

  return (
    <ScreenContainer tab="Today" title="Trạng thái lời nhắc" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.heading}>{tr(next ? `Lời nhắc lúc ${next.time}` : 'Chưa có lời nhắc sắp tới')}</Text>
        <SummaryList
          rows={[
            ['Lịch thuốc', plan ? `${plan.schedules} lịch đang hiệu lực` : 'Chưa chuẩn bị'],
            ['Lời nhắc đã đặt', plan ? `${status?.scheduledCount ?? 0} trên thiết bị này · ${plan.horizonDays} ngày tới` : 'Chưa có'],
            ['Thiết bị nhận', status?.deviceName ?? ''],
            ['Chuẩn bị lời nhắc', !status?.enabled ? 'Chưa bật' : plan && !status.stale ? 'Đã chuẩn bị' : 'Cần cập nhật'],
          ]}
        />
        <NoteText>{tr('Mình chưa kiểm tra được thông báo có thực sự hiện trên thiết bị. Mở lời nhắc chỉ điều hướng; việc ghi nhận thuốc là thao tác riêng.')}</NoteText>
        <AuthErrorState message={error} />
        <PrimaryButton title="Cập nhật lời nhắc" variant="secondary" disabled={!ready} loading={busy} onPress={() => void update()} />
        {next ? <GradientButton title="Mở lần dùng từ thông báo" onPress={() => navigation.navigate('DoseDetail', { occurrenceId: next.occurrenceId })} /> : null}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
