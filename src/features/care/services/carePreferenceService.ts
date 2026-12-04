import * as SecureStore from 'expo-secure-store';
import { DEFAULT_CARE_REMINDERS } from '../utils/careMeta';
import type { CareReminderPreference } from '../types';

/** Tùy chọn nhắc phối hợp (HM-SCR-48) theo tài khoản, lưu trên máy này. Tách riêng với nhắc thuốc. */
const key = (accountId: string) => `healmata.care.reminders.${accountId.replace(/[^A-Za-z0-9._-]/g, '_')}`;

export const validateQuietFrom = (v: string) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v.trim()) ? null : 'Giờ không hợp lệ (ví dụ 21:00)');

export const carePreferenceService = {
  load: async (accountId: string): Promise<CareReminderPreference> => {
    try {
      const raw = await SecureStore.getItemAsync(key(accountId));
      const v = raw ? (JSON.parse(raw) as Partial<CareReminderPreference>) : null;
      return { ...DEFAULT_CARE_REMINDERS, ...(v ?? {}), quietFrom: v && typeof v.quietFrom === 'string' && !validateQuietFrom(v.quietFrom) ? v.quietFrom : DEFAULT_CARE_REMINDERS.quietFrom };
    } catch {
      return { ...DEFAULT_CARE_REMINDERS };
    }
  },
  save: async (accountId: string, value: CareReminderPreference): Promise<void> => {
    await SecureStore.setItemAsync(key(accountId), JSON.stringify({ ...value, quietFrom: value.quietFrom.trim() }));
  },
};
