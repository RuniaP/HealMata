import { useTranslation } from '../i18n/language';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, sizes, spacing, typography } from '../theme';
import type { MainTabParamList } from '../types';
import { AppIcon, type AppIconName } from './AppIcon';

export const TAB_ITEMS: { name: keyof MainTabParamList; label: string; icon: AppIconName }[] = [
  { name: 'Today', label: 'Hôm nay', icon: 'home-outline' },
  { name: 'Medication', label: 'Thuốc', icon: 'pill' },
  { name: 'Health', label: 'Sức khỏe', icon: 'heart-outline' },
  { name: 'Family', label: 'Gia đình', icon: 'people-outline' },
  { name: 'Account', label: 'Cá nhân', icon: 'person-outline' },
];

type Props = { activeRoute: keyof MainTabParamList; onSelect: (name: keyof MainTabParamList) => void };

/** Thanh tab dưới cùng, dùng chung cho bottom tab thật và cho các màn phụ (để thanh tab luôn hiện như prototype). */
export function AppTabBar({ activeRoute, onSelect }: Props) {
  const tr = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { height: sizes.tabBar.height + insets.bottom, paddingBottom: insets.bottom + spacing.xs }]}
    >
      {TAB_ITEMS.map((item) => {
        const active = item.name === activeRoute;
        const color = active ? colors.tabActive : colors.tabInactive;
        return (
          <Pressable
            key={item.name}
            accessibilityRole="tab"
            accessibilityLabel={tr(item.label)}
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(item.name)}
            style={styles.item}
          >
            <AppIcon name={item.icon} size={sizes.icon.md} color={color} />
            <Text style={[typography.tabLabel, { color }]}>{tr(item.label)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingTop: spacing.xs,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
});
