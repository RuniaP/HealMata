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
import { ProfileSwitchBar } from '../../../profile';
import { showComingSoon } from '../comingSoon';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Account'>,
  NativeStackScreenProps<AppStackParamList>
>;

/** Cá nhân (prototype HM-SCR-19): thông tin tài khoản, các mục quản lý và Đăng xuất. */
export function AccountScreen({ navigation }: Props) {
  const user = useCurrentUser();
  const logout = useAuthStore((s) => s.logout);
  const setSessionExpired = useAuthStore((s) => s.setSessionExpired);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const onLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout(); // xóa token, user, lỗi; Root navigator tự chuyển về Welcome
  };

  return (
    <ScreenContainer edges={['top']} title="Cá nhân">
      <ProfileSwitchBar />
      <Card style={styles.hero}>
        <Image source={images.mascot} style={styles.mascot} resizeMode="contain" />
        <View style={styles.heroText}>
          <Text style={styles.name}>{user?.fullName ?? ''}</Text>
          <Text style={styles.contact}>{user?.email ?? ''}</Text>
        </View>
      </Card>

      <Card style={styles.list}>
        <MenuRow icon="notifications-outline" title="Lời nhắc" subtitle="Thông báo và thiết bị" onPress={() => navigation.navigate('Notification')} />
        <MenuRow icon="people-outline" title="Gia đình và quyền" subtitle="Kết nối và ngừng chia sẻ" onPress={() => navigation.navigate('Family')} />
        <MenuRow icon="sync-outline" title="Đồng bộ" subtitle="Thao tác đang chờ trên máy" onPress={showComingSoon} />
        <MenuRow icon="shield-checkmark-outline" title="Dữ liệu và tài khoản" subtitle="Xuất dữ liệu / Yêu cầu xóa" onPress={() => navigation.navigate('DataAccount')} />
        <MenuRow icon="star-outline" title="Family Plus" subtitle="Quyền lợi và khôi phục" onPress={() => navigation.navigate('Subscription')} />
        <MenuRow icon="help-circle-outline" title="Trợ giúp" subtitle="Theo dõi yêu cầu và phản ánh" onPress={() => navigation.navigate('Help')} isLast />
      </Card>

      <PrimaryButton title="Đăng xuất" variant="ghost" onPress={() => setConfirmLogout(true)} />
      {__DEV__ ? (
        <PrimaryButton title="Test: giả lập API 401" variant="ghost" onPress={() => void setSessionExpired()} />
      ) : null}

      <ConfirmDialog
        visible={confirmLogout}
        title="Đăng xuất tài khoản?"
        message="Bạn cần đăng nhập lại để tiếp tục dùng HealMata trên thiết bị này."
        onRequestClose={() => setConfirmLogout(false)}
        actions={[
          { title: 'Đăng xuất', variant: 'secondary', loading: loggingOut, onPress: onLogout },
          { title: 'Ở lại', variant: 'ghost', onPress: () => setConfirmLogout(false) },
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
