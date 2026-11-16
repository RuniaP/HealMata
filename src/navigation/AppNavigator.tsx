import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../types';
import { FirstSetupScreen, useAuthStore } from '../features/auth';
import { ScreenPlaceholder } from '../components';
import { DataAccountScreen, HelpScreen } from '../features/account';
import {
  DoseDetailScreen,
  DoseHistoryScreen,
  MedicationDetailScreen,
  MedicationFormScreen,
  MedicationReviewScreen,
} from '../features/medication';
import { ProfileCreateScreen, ProfileSelectScreen } from '../features/profile';
import { MainTabNavigator } from './MainTabNavigator';

const Stack = createNativeStackNavigator<AppStackParamList>();

const NotificationScreen = () => <ScreenPlaceholder title="Thông báo" />;
const SubscriptionScreen = () => <ScreenPlaceholder title="Gói dịch vụ" />;

export function AppNavigator() {
  const firstSetupCompleted = useAuthStore((s) => s.currentUser?.firstSetupCompleted ?? false);
  return (
    <Stack.Navigator
      initialRouteName={firstSetupCompleted ? 'MainTabs' : 'FirstSetup'}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="FirstSetup" component={FirstSetupScreen} />
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      <Stack.Screen name="Notification" component={NotificationScreen} />
      <Stack.Screen name="Subscription" component={SubscriptionScreen} />
      <Stack.Screen name="Help" component={HelpScreen} />
      <Stack.Screen name="DataAccount" component={DataAccountScreen} />
      <Stack.Screen name="MedicationForm" component={MedicationFormScreen} />
      <Stack.Screen name="MedicationReview" component={MedicationReviewScreen} />
      <Stack.Screen name="MedicationDetail" component={MedicationDetailScreen} />
      <Stack.Screen name="DoseDetail" component={DoseDetailScreen} />
      <Stack.Screen name="DoseHistory" component={DoseHistoryScreen} />
      <Stack.Screen name="ProfileSelect" component={ProfileSelectScreen} />
      <Stack.Screen name="ProfileCreate" component={ProfileCreateScreen} />
    </Stack.Navigator>
  );
}
