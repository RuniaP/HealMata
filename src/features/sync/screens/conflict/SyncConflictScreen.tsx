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

/**
 * Cần xem lại dữ liệu (prototype HM-STA-05 / SCR-38). Không ghi đè tự động: bản trên máy không được chấp nhận,
 * người dùng tải lại bản hiện tại rồi tự tạo thay đổi có chủ ý.
 */
export function SyncConflictScreen({ navigation }: Props) {
  const { ops, load, remove } = useSyncStore();
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  const op = ops.find((o) => o.status === 'CONFLICT') ?? null;

  const onReload = async () => {
    if (!op) return;
    await remove(op.id); // bản trên máy không được server chấp nhận nên bỏ; không chuyển nó sang dữ liệu khác
    if (op.kind === 'DOSE_CONFIRM') navigation.navigate('DoseDetail', { occurrenceId: (op.payload as DoseConfirmPayload).occurrenceId });
    else if (op.kind === 'CARE_COMPLETE') navigation.navigate('CareWorkDetail', { taskId: (op.payload as CareCompletePayload).taskId });
    else navigation.navigate('MainTabs', { screen: 'Health' });
  };

  return (
    <ScreenContainer tab="Family" title="Cần xem lại dữ liệu" onBack={() => navigation.goBack()}>
      {op ? (
        <Card>
          <Text style={styles.heading}>Bản nguồn đã được cập nhật</Text>
          <SummaryList
            rows={[
              ['Thao tác', `${OP_LABEL[op.kind]} · ${shortOpId(op.id)}`],
              ['Bản trên máy', 'Chưa được server chấp nhận'],
              ['Bản hiện tại', 'Phiên bản mới hơn'],
              ['Hành động', 'Xem lại, rồi tạo thay đổi có chủ ý'],
            ]}
          />
          <NoteText>Không ghi đè tự động. Bản ghi đã có không bị chuyển sang một lần dùng khác.</NoteText>
          <GradientButton title="Tải lại bản hiện tại" onPress={() => void onReload()} />
          <PrimaryButton title="Về danh sách đồng bộ" variant="ghost" onPress={() => navigation.navigate('Sync')} />
        </Card>
      ) : (
        <Card>
          <NoteText>Không có xung đột cần xem lại.</NoteText>
          <PrimaryButton title="Về danh sách đồng bộ" variant="secondary" onPress={() => navigation.navigate('Sync')} />
        </Card>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
