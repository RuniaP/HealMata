import { useTranslation } from '../../../../i18n/language';
import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { images } from '../../../../assets';
import { Card, ConfirmDialog, MenuRow, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, sizes, spacing, typography } from '../../../../theme';
import type { AppStackParamList, MainTabParamList } from '../../../../types';
import { useAuthStore, useCurrentUser } from '../../../auth';
import { useConnectivityStore } from '../../../../services/connectivity';
import { useSyncStore } from '../../../sync/stores/syncStore';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Account'>,
  NativeStackScreenProps<AppStackParamList>
>;

/** Cá nhân (prototype HM-SCR-19): thông tin tài khoản, các mục quản lý và Đăng xuất. */
export function AccountScreen({ navigation }: Props) {
  const tr = useTranslation();
  const user = useCurrentUser();
  const logout = useAuthStore((s) => s.logout);
  const setSessionExpired = useAuthStore((s) => s.setSessionExpired);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [needConnection, setNeedConnection] = useState(false);
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const pending = useSyncStore((s) => s.ops.length);

  const onLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout(); // xóa token, user, lỗi; Root navigator tự chuyển về Welcome
  };

  // HM-POP-08 "Đồng bộ trước": gửi các thao tác chờ rồi mới đăng xuất.
  const onSyncFirst = async () => {
    setSyncNote(null);
    if (useConnectivityStore.getState().isOffline()) {
      setNeedConnection(true);
      return;
    }
    const report = await useSyncStore.getState().syncNow();
    if (!report || report.remaining === 0) {
      setConfirmLogout(false);
      await onLogout();
      return;
    }
    setSyncNote(
      report.authRequired
        ? 'Phiên đăng nhập đã hết hạn nên chưa gửi được. Bạn có thể ở lại hoặc đăng xuất và bỏ phần chưa gửi.'
        : `Còn ${report.remaining} thao tác chưa gửi được (cần xem lại hoặc chưa có kết nối).`,
    );
  };

  // "Đăng xuất và bỏ phần chưa gửi": bỏ thao tác của tài khoản này rồi đăng xuất.
  const onDiscardAndLogout = async () => {
    await useSyncStore.getState().discardAll();
    await onLogout();
  };

  return (
    <ScreenContainer edges={['top']} title="Cá nhân">
      <Card style={styles.hero}>
        <Image source={images.mascot} style={styles.mascot} resizeMode="contain" />
        <View style={styles.heroText}>
          <Text style={styles.name}>{user?.fullName ?? ''}</Text>
          <Text style={styles.contact}>{user?.email ?? ''}</Text>
        </View>
      </Card>

      <Card style={styles.list}>
        <MenuRow icon="notifications-outline" title={tr('Lời nhắc')} subtitle={tr('Thông báo và thiết bị')} onPress={() => navigation.navigate('Notification')} />
        <MenuRow icon="people-outline" title={tr('Gia đình và quyền')} subtitle={tr('Kết nối và ngừng chia sẻ')} onPress={() => navigation.navigate('Family')} />
        <MenuRow icon="sync-outline" title={tr('Đồng bộ')} subtitle={tr(pending > 0 ? `${pending} thao tác đang chờ trên máy` : 'Thao tác đang chờ trên máy')} onPress={() => navigation.navigate('Sync')} />
        <MenuRow icon="shield-checkmark-outline" title={tr('Dữ liệu và tài khoản')} subtitle={tr('Xuất dữ liệu / Yêu cầu xóa')} onPress={() => navigation.navigate('DataAccount')} />
        <MenuRow icon="star-outline" title="Family Plus" subtitle={tr('Quyền lợi và khôi phục')} onPress={() => navigation.navigate('Subscription')} />
        <MenuRow icon="help-circle-outline" title={tr('Trợ giúp')} subtitle={tr('Theo dõi yêu cầu và phản ánh')} onPress={() => navigation.navigate('Help')} isLast />
      </Card>

      <PrimaryButton title="Đăng xuất" variant="ghost" onPress={() => {
        setSyncNote(null);
        setConfirmLogout(true);
      }} />
      {__DEV__ ? (
        <PrimaryButton title="Test: giả lập API 401" variant="ghost" onPress={() => void setSessionExpired()} />
      ) : null}

      <ConfirmDialog
        visible={confirmLogout}
        title="Đăng xuất tài khoản?"
        message={
          pending > 0
            ? `Có ${pending} thao tác local đang chờ. Lệnh đang gửi hoặc chưa rõ có thể đã được nhận; bỏ local không hoàn tác server.${syncNote ? `\n\n${syncNote}` : ''}`
            : 'Bạn cần đăng nhập lại để tiếp tục dùng HealMata trên thiết bị này.'
        }
        onRequestClose={() => setConfirmLogout(false)}
        actions={
          pending > 0
            ? [
                { title: 'Đồng bộ trước', variant: 'primary', onPress: onSyncFirst },
                { title: 'Đăng xuất và bỏ phần chưa gửi', variant: 'secondary', loading: loggingOut, onPress: onDiscardAndLogout },
                { title: 'Ở lại', variant: 'ghost', onPress: () => setConfirmLogout(false) },
              ]
            : [
                { title: 'Đăng xuất', variant: 'secondary', loading: loggingOut, onPress: onLogout },
                { title: 'Ở lại', variant: 'ghost', onPress: () => setConfirmLogout(false) },
              ]
        }
      />
      <ConfirmDialog
        visible={needConnection}
        title="Cần kết nối để tiếp tục"
        message="Thao tác này chưa được gửi. Bản nhập vẫn được giữ trên máy."
        onRequestClose={() => setNeedConnection(false)}
        actions={[
          {
            title: 'Kết nối lại',
            variant: 'primary',
            onPress: async () => {
              const online = await useConnectivityStore.getState().probe();
              setNeedConnection(false);
              if (online) await onSyncFirst();
            },
          },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setNeedConnection(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.smMd },
  mascot: { width: sizes.mascot.small.width, height: sizes.mascot.small.height },
  heroText: { flex: 1 },
  name: { ...typography.title, color: colors.textPrimary },
  contact: { ...typography.lead, color: colors.textSecondary },
  list: { padding: 0, overflow: 'hidden' },
});
