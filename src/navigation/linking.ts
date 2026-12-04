import * as Linking from 'expo-linking';
import type { LinkingOptions } from '@react-navigation/native';
import type { RootStackParamList } from '../types';

// Chưa đăng nhập: các link của App stack không khớp route nên rơi về Auth stack (Login).
export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [Linking.createURL('/'), 'healmata://'],
  config: {
    screens: {
      Auth: { initialRouteName: 'Welcome', screens: { Welcome: 'welcome', Login: 'login' } },
      App: {
        screens: {
          MainTabs: {
            screens: {
              Today: 'home',
              Medication: 'medication',
              Health: 'health',
              Family: 'family',
              Account: 'account',
            },
          },
          Notification: 'notification',
          ReminderPlan: 'reminder-plan',
          Sync: 'sync',
          SyncConflict: 'sync-conflict',
          ReminderDevices: 'reminder-devices',
          Subscription: 'subscription',
        },
      },
    },
  },
};
