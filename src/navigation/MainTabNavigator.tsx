import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AppTabBar } from '../components';
import type { MainTabParamList } from '../types';
import { AccountScreen } from '../features/account';
import { FamilyScreen, withAccess } from '../features/family';
import { HealthScreen } from '../features/health';
import { MedicationScreen } from '../features/medication';
import { TodayScreen } from '../features/home';

const Tab = createBottomTabNavigator<MainTabParamList>();

const GuardedMedicationScreen = withAccess(MedicationScreen, 'canViewSchedule', 'Thuốc của tôi');
const GuardedHealthScreen = withAccess(HealthScreen, 'canViewHealth', 'Lịch sử sức khỏe');

export function MainTabNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Today"
      screenOptions={{ headerShown: false, animation: 'none' }}
      tabBar={({ state, navigation }) => (
        <AppTabBar
          activeRoute={state.routeNames[state.index] as keyof MainTabParamList}
          onSelect={(name) => navigation.navigate(name)}
        />
      )}
    >
      <Tab.Screen name="Today" component={TodayScreen} options={{ title: 'Hôm nay' }} />
      <Tab.Screen name="Medication" component={GuardedMedicationScreen} options={{ title: 'Thuốc' }} />
      <Tab.Screen name="Health" component={GuardedHealthScreen} options={{ title: 'Sức khỏe' }} />
      <Tab.Screen name="Family" component={FamilyScreen} options={{ title: 'Gia đình' }} />
      <Tab.Screen name="Account" component={AccountScreen} options={{ title: 'Cá nhân' }} />
    </Tab.Navigator>
  );
}
