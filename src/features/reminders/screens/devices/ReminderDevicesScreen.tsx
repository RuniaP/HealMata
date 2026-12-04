import React, { useCallback, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ConfirmDialog, MenuRow, NoteText, PrimaryButton, ScreenContainer, StatusPill } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { useReminderStore } from '../../stores';

type Props = NativeStackScreenProps<AppStackParamList, 'ReminderDevices'>;

/**
 * Thiết bị nhận nhắc (prototype HM-SCR-37). Lời nhắc là thông báo cục bộ đặt riêng trên từng thiết bị,
 * nên app chỉ đặt và hủy được lời nhắc trên chính thiết bị này.
 */
export function ReminderDevicesScreen({ navigation }: Props) {
  const { status, busy, error, load, cancelLocal } = useReminderStore();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setDone(false);
      void load();
    }, [load]),
  );

  const onCancel = async () => {
    setConfirm(false);
    setDone(await cancelLocal());
  };

  return (
    <ScreenContainer tab="Today" title="Thiết bị nhận nhắc" onBack={() => navigation.goBack()}>
      <Card style={styles.list}>
        <Text style={styles.heading}>Thiết bị của bạn</Text>
        <MenuRow
          icon="phone-portrait-outline"
          title={status?.deviceName ?? 'Thiết bị này'}
          subtitle={status?.enabled ? `${status.scheduledCount} lời nhắc đang chờ` : 'Chưa bật nhắc thuốc'}
          trailing={<StatusPill label={status?.enabled ? 'Đang nhận' : 'Chưa bật'} />}
          onPress={() => undefined}
          isLast
        />
      </Card>
      <NoteText>Lời nhắc được đặt riêng trên từng thiết bị. HealMata chỉ đặt và hủy được lời nhắc trên thiết bị này; máy cũ hoặc đang offline có thể còn lời nhắc đã đặt trước đó.</NoteText>
      <AuthErrorState message={error} />
      {done ? <NoteText>Đã hủy các lời nhắc trên thiết bị này. Bật lại hoặc "Cập nhật lời nhắc" để đặt lại.</NoteText> : null}
      <PrimaryButton title="Hủy lời nhắc trên thiết bị này" variant="ghost" loading={busy} disabled={!status || status.scheduledCount === 0} onPress={() => setConfirm(true)} />
      <ConfirmDialog
        visible={confirm}
        title="Hủy lời nhắc trên thiết bị này?"
        message="Các lời nhắc đã đặt sẽ bị xóa khỏi thiết bị. Lịch thuốc và các ghi nhận không thay đổi."
        onRequestClose={() => setConfirm(false)}
        actions={[
          { title: 'Hủy lời nhắc', variant: 'danger', onPress: onCancel },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setConfirm(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { padding: 0, overflow: 'hidden' },
  heading: { ...typography.heading, color: colors.textPrimary, padding: spacing.md, paddingBottom: spacing.sm },
});
