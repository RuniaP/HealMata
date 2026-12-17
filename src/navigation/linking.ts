import * as Linking from 'expo-linking';
import type { LinkingOptions } from '@react-navigation/native';
import type { RootStackParamList } from '../types';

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
