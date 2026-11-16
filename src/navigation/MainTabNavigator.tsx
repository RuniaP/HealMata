import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AppIcon, type AppIconName } from '../components';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { MainTabParamList } from '../types';
import { colors, sizes, spacing, typography } from '../theme';
import { AccountScreen } from '../features/account';
import { FamilyScreen, HealthScreen } from '../features/main';
import { MedicationScreen } from '../features/medication';
import { TodayScreen } from '../features/home';

const Tab = createBottomTabNavigator<MainTabParamList>();

const ICONS: Record<keyof MainTabParamList, AppIconName> = {
  Today: 'home-outline',
  Medication: 'pill',
  Health: 'heart-outline',
  Family: 'people-outline',
  Account: 'person-outline',
};

export function MainTabNavigator() {
  // Thanh điều hướng/gesture bar của điện thoại: cộng phần inset phía dưới để tab bar không bị đè.
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      initialRouteName="Today"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarLabelStyle: typography.tabLabel,
        tabBarStyle: {
          height: sizes.tabBar.height + insets.bottom,
          paddingTop: spacing.xs,
          paddingBottom: insets.bottom + spacing.xs,
          backgroundColor: colors.surface,
          borderTopColor: colors.divider,
        },
        tabBarIcon: ({ color }) => <AppIcon name={ICONS[route.name]} size={sizes.icon.md} color={color} />,
      })}
    >
      <Tab.Screen name="Today" component={TodayScreen} options={{ title: 'Hôm nay' }} />
      <Tab.Screen name="Medication" component={MedicationScreen} options={{ title: 'Thuốc' }} />
      <Tab.Screen name="Health" component={HealthScreen} options={{ title: 'Sức khỏe' }} />
      <Tab.Screen name="Family" component={FamilyScreen} options={{ title: 'Gia đình' }} />
      <Tab.Screen name="Account" component={AccountScreen} options={{ title: 'Cá nhân' }} />
    </Tab.Navigator>
  );
}
