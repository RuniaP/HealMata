import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import type { AppStackParamList } from '../../../types';
import { useAuthStore } from '../../auth/stores/authStore';
import { reminderService } from '../services/reminderService';
import { useReminderStore } from '../stores/reminderStore';

export function useReminderBootstrap() {
  const navigation = useNavigation<NavigationProp<AppStackParamList>>();
  const accountId = useAuthStore((s) => s.currentUser?.accountId);

  useEffect(() => {
    if (!accountId) return undefined;
    const refresh = () => {
      const store = useReminderStore.getState();
      void store.load().then(() => store.refreshIfEnabled());
    };
    refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [accountId]);

  useEffect(() => {
    if (!accountId) return undefined;
    return reminderService.onOpen((payload) => {
      const auth = useAuthStore.getState();
      if (auth.currentUser?.profiles.some((p) => p.profileId === payload.profileId)) auth.setActiveProfile(payload.profileId);
      navigation.navigate('DoseDetail', { occurrenceId: payload.occurrenceId });
    });
  }, [accountId, navigation]);
}
