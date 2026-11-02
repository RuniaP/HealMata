import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../types';
import { FirstSetupScreen, useAuthStore } from '../features/auth';
import { ScreenPlaceholder } from '../components';
import { MainTabNavigator } from './MainTabNavigator';

const Stack = createNativeStackNavigator<AppStackParamList>();

const NotificationScreen = () => <ScreenPlaceholder title="Thông báo" />;
const SubscriptionScreen = () => <ScreenPlaceholder title="Gói dịch vụ" />;

export function AppNavigator() {
  const firstSetupCompleted = useAuthStore((s) => s.firstSetupCompleted);
  return (
    <Stack.Navigator
      initialRouteName={firstSetupCompleted ? 'MainTabs' : 'FirstSetup'}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="FirstSetup" component={FirstSetupScreen} />
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      <Stack.Screen name="Notification" component={NotificationScreen} />
      <Stack.Screen name="Subscription" component={SubscriptionScreen} />
    </Stack.Navigator>
  );
}
