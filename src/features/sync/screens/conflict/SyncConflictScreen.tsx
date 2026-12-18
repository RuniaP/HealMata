import { useTranslation } from '../../../../i18n/language';
import React, { useCallback } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useSyncStore } from '../../stores';
import type { CareCompletePayload, DoseConfirmPayload } from '../../types';
import { OP_LABEL, shortOpId } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'SyncConflict'>;

export function SyncConflictScreen({ navigation }: Props) {
  const tr = useTranslation();
  const { ops, load, remove } = useSyncStore();
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  const op = ops.find((o) => o.status === 'CONFLICT') ?? null;

  const onReload = async () => {
    if (!op) return;
    await remove(op.id);
    if (op.kind === 'DOSE_CONFIRM') navigation.navigate('DoseDetail', { occurrenceId: (op.payload as DoseConfirmPayload).occurrenceId });
    else if (op.kind === 'CARE_COMPLETE') navigation.navigate('CareWorkDetail', { taskId: (op.payload as CareCompletePayload).taskId });
    else navigation.navigate('MainTabs', { screen: 'Health' });
  };

  return (
    <ScreenContainer tab="Family" title="Cần xem lại dữ liệu" onBack={() => navigation.goBack()}>
      {op ? (
        <Card>
          <Text style={styles.heading}>{tr('Bản nguồn đã được cập nhật')}</Text>
          <SummaryList
            rows={[
              ['Thao tác', `${OP_LABEL[op.kind]} · ${shortOpId(op.id)}`],
              ['Bản trên máy', 'Chưa được server chấp nhận'],
              ['Bản hiện tại', 'Phiên bản mới hơn'],
              ['Hành động', 'Xem lại, rồi tạo thay đổi có chủ ý'],
            ]}
          />
          <NoteText>{tr('Không ghi đè tự động. Bản ghi đã có không bị chuyển sang một lần dùng khác.')}</NoteText>
          <GradientButton title="Tải lại bản hiện tại" onPress={() => void onReload()} />
          <PrimaryButton title="Về danh sách đồng bộ" variant="ghost" onPress={() => navigation.navigate('Sync')} />
        </Card>
      ) : (
        <Card>
          <NoteText>{tr('Không có xung đột cần xem lại.')}</NoteText>
          <PrimaryButton title="Về danh sách đồng bộ" variant="secondary" onPress={() => navigation.navigate('Sync')} />
        </Card>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
