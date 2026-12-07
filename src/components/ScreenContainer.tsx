import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { colors, safeArea, spacing } from '../theme';
import type { MainTabParamList } from '../types';
import { OfflineBanner } from './OfflineBanner';
import { ProfileSwitchBar } from './ProfileSwitchBar';
import { ScreenHeader } from './ScreenHeader';
import { StackTabBar } from './StackTabBar';

type Props = {
  children: React.ReactNode;
  title?: string;
  onBack?: () => void;
  /** Nút bên phải thanh tiêu đề (ví dụ trợ giúp). */
  headerRight?: React.ReactNode;
  scroll?: boolean;
  /** Màn trong bottom tab chỉ cần safe area phía trên. */
  edges?: Edge[];
  /** Màn phụ: hiện thanh tab ở dưới, tab này được đánh dấu đang chọn. */
  tab?: keyof MainTabParamList;
  contentStyle?: StyleProp<ViewStyle>;
  /** Thanh hồ sơ đang xem ("Đổi hồ sơ") hiện MẶC ĐỊNH như nút quay lại. Chỉ tắt ở màn chọn/tạo hồ sơ hoặc màn tự đặt vị trí (Hôm nay). */
  profileBar?: boolean;
};

export function ScreenContainer({
  children,
  title,
  onBack,
  headerRight,
  scroll = true,
  edges,
  tab,
  contentStyle,
  profileBar = true,
}: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={edges ?? (tab ? ['top'] : ['top', 'bottom'])}>
      {title || onBack ? <ScreenHeader title={title} onBack={onBack} right={headerRight} /> : null}
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.content, contentStyle]}
          >
            <OfflineBanner />
            {profileBar ? <ProfileSwitchBar /> : null}
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.content, styles.flex, contentStyle]}>
            <OfflineBanner />
            {profileBar ? <ProfileSwitchBar /> : null}
            {children}
          </View>
        )}
      </KeyboardAvoidingView>
      {tab ? <StackTabBar tab={tab} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: safeArea.authContentPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
});
