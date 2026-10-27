import * as Linking from 'expo-linking';
import type { LinkingOptions } from '@react-navigation/native';
import type { RootStackParamList } from '../types';

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [Linking.createURL('/'), 'healmata://'],
  config: {
    screens: {
      Auth: { screens: { Login: 'login' } },
      App: {
        screens: {
          Home: 'home',
          Medication: 'medication',
          Family: 'family',
          Notification: 'notification',
          Subscription: 'subscription',
        },
      },
    },
  },
};