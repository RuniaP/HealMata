import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import type { MainTabParamList } from '../types';
import { colors, sizes, typography } from '../theme';
import { AccountScreen, FamilyScreen, HealthScreen, MedicationScreen, TodayScreen } from '../features/main';

const Tab = createBottomTabNavigator<MainTabParamList>();

type IconName = keyof typeof Ionicons.glyphMap;
const ICONS: Record<keyof MainTabParamList, IconName> = {
  Today: 'home-outline',
  Medication: 'medical-outline',
  Health: 'heart-outline',
  Family: 'people-outline',
  Account: 'person-outline',
};

export function MainTabNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Today"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarLabelStyle: typography.tabLabel,
        tabBarStyle: { height: sizes.tabBar.height, backgroundColor: colors.surface, borderTopColor: colors.divider },
        tabBarIcon: ({ color }) => <Ionicons name={ICONS[route.name]} size={sizes.icon.md} color={color} />,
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
