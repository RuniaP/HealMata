import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useState } from 'react';
import { Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ConfirmDialog, GradientButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { useReminderStore } from '../../stores';
import type { PermissionState } from '../../types';

type Props = NativeStackScreenProps<AppStackParamList, 'Notification'>;

const PERMISSION_LABEL: Record<PermissionState, string> = {
  granted: 'Đã cho phép',
  denied: 'Đã tắt trong cài đặt máy',
  undetermined: 'Chưa cho phép',
};

/** Lời nhắc thuốc (prototype HM-SCR-18): bật nhắc, quyền thông báo, thiết bị nhận, chuẩn bị lời nhắc. */
export function RemindersScreen({ navigation }: Props) {
  const tr = useTranslation();
  const { status, busy, error, load, toggle, askPermission, update } = useReminderStore();
  const [asking, setAsking] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const enabled = status?.enabled ?? false;
  const permission = status?.permission ?? 'undetermined';
  const plan = status?.plan ?? null;
  const prepared = !enabled ? 'Chưa bật' : plan && !status?.stale ? `Đã chuẩn bị · ${plan.count} lời nhắc` : 'Cần cập nhật';

  const onToggle = async (next: boolean) => {
    const r = await toggle(next);
    if (r === 'needsPermission') setAsking(true); // popup HM-POP-01
  };

  const onAllow = async () => {
    const p = await askPermission();
    setAsking(false);
    if (p === 'granted') await update();
  };

  return (
    <ScreenContainer tab="Today" title="Lời nhắc thuốc" onBack={() => navigation.goBack()}>
      <Card>
        <View style={styles.toggleRow}>
          <View style={styles.toggleText}>
            <Text style={styles.heading}>{tr('Lời nhắc của bạn')}</Text>
            <Text style={styles.sub}>{tr('Nhắc thuốc trong ứng dụng')}</Text>
          </View>
          <Switch value={enabled} disabled={busy || !status} onValueChange={onToggle} trackColor={{ true: colors.primary }} accessibilityLabel={tr('Nhắc thuốc trong ứng dụng')} />
        </View>
        <SummaryList
          rows={[
            ['Thông báo trên thiết bị', PERMISSION_LABEL[permission]],
            ['Thiết bị nhận', status?.deviceName ?? ''],
            ['Chuẩn bị lời nhắc', prepared],
          ]}
        />
        <AuthErrorState message={error} />
        {enabled && permission !== 'granted' ? (
          <GradientButton title={permission === 'denied' ? 'Mở cài đặt thông báo' : 'Cho phép thông báo'} onPress={() => (permission === 'denied' ? void Linking.openSettings() : setAsking(true))} />
        ) : null}
        {enabled && permission === 'granted' ? <PrimaryButton title="Cập nhật lời nhắc" loading={busy} onPress={() => void update()} /> : null}
        <PrimaryButton title="Xem trạng thái lời nhắc" variant="secondary" onPress={() => navigation.navigate('ReminderPlan')} />
        <PrimaryButton title="Quản lý thiết bị nhận" variant="ghost" onPress={() => navigation.navigate('ReminderDevices')} />
        <NoteText>{tr('Bạn vẫn có thể xem lịch và ghi nhận thuốc khi không bật lời nhắc.')}</NoteText>
      </Card>

      <ConfirmDialog
        visible={asking}
        title="Nhận lời nhắc từ HealMata?"
        message="Thông báo dùng nội dung riêng tư tối thiểu. Bạn vẫn xem và ghi nhận thuốc khi không bật thông báo."
        onRequestClose={() => setAsking(false)}
        actions={[
          { title: 'Cho phép', variant: 'primary', onPress: onAllow },
          { title: 'Để sau', variant: 'secondary', onPress: () => setAsking(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  toggleText: { flex: 1, paddingRight: spacing.md },
  heading: { ...typography.heading, color: colors.textPrimary },
  sub: { ...typography.lead, color: colors.textSecondary },
});
