import { useTranslation } from '../i18n/language';
import { LanguageButton } from './LanguageButton';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type NavigationProp } from '@react-navigation/native';
import type { AppStackParamList } from '../types';
import { useCurrentUser } from '../features/auth/stores/authSelectors';
import { HelpHeaderButton } from './HelpHeaderButton';
import { colors, safeArea, sizes, typography } from '../theme';

type Props = { title?: string; onBack?: () => void; right?: React.ReactNode };

export function ScreenHeader({ title, onBack, right }: Props) {
  const tr = useTranslation();
  const user = useCurrentUser();
  const route = useRoute();
  // Nút ?
  const help = user && route.name !== 'Help' ? <HelpHeaderButton /> : null;
  // Màn không tự khai báo onBack vẫn có nút quay lại: lùi một bước, không có lịch sử thì về Hôm nay.
  const navigation = useNavigation<NavigationProp<AppStackParamList>>();
  const canPop = navigation.canGoBack?.() ?? false;
  const toHome = !!user && route.name !== 'Today' && (navigation.getState?.()?.routeNames as string[] | undefined)?.some((n) => n === 'Today' || n === 'MainTabs') === true;
  const back = onBack ?? (canPop ? () => navigation.goBack() : toHome ? () => navigation.navigate('MainTabs', { screen: 'Today' }) : undefined);
  return (
    <View style={styles.row}>
      {back ? (
        <Pressable accessibilityLabel={tr('Quay lại')} onPress={back} style={styles.back} hitSlop={8}>
          <Ionicons name="chevron-back" size={sizes.headerButton.icon} color={colors.primary} />
        </Pressable>
      ) : null}
      {title ? <Text style={styles.title}>{tr(title)}</Text> : <View style={styles.spacer} />}
      {right ?? help}
      <LanguageButton />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: safeArea.horizontalScreenPadding,
    gap: 4,
  },
  back: { width: sizes.headerButton.size, height: sizes.headerButton.size, alignItems: 'center', justifyContent: 'center' },
  title: { ...typography.title, color: colors.textPrimary, flex: 1 },
  spacer: { flex: 1 },
});
