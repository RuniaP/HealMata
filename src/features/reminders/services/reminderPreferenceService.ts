import * as SecureStore from 'expo-secure-store';
import type { ReminderPlanResult } from '../types';

export type StoredReminderPreference = { enabled: boolean; plan: ReminderPlanResult | null };

export type ReminderPreferenceStore = {
  load: (accountId: string) => Promise<StoredReminderPreference>;
  save: (accountId: string, value: StoredReminderPreference) => Promise<void>;
};

const key = (accountId: string) => `healmata.reminders.${accountId.replace(/[^A-Za-z0-9._-]/g, '_')}`;
const EMPTY: StoredReminderPreference = { enabled: false, plan: null };

export const reminderPreferenceStore: ReminderPreferenceStore = {
  load: async (accountId) => {
    try {
      const raw = await SecureStore.getItemAsync(key(accountId));
      if (!raw) return EMPTY;
      const v = JSON.parse(raw) as Partial<StoredReminderPreference>;
      return { enabled: v.enabled === true, plan: v.plan ?? null };
    } catch {
      return EMPTY; // dữ liệu hỏng hoặc không đọc được: coi như chưa bật
    }
  },
  save: async (accountId, value) => {
    await SecureStore.setItemAsync(key(accountId), JSON.stringify(value));
  },
};
