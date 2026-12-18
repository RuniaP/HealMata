import { useLanguage } from '../../../i18n/language';
import { translator } from '../../../i18n/translate';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { REMINDER_ID_PREFIX } from '../utils/reminderPlan';
import type { PermissionState, PlannedReminder, ReminderPayload } from '../types';
import type { NotificationPort } from './notificationPort';

const CHANNEL_ID = 'medication-reminders';

// Thông báo cũng hiện khi app đang mở.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

let channelReady = false;
async function ensureChannel() {
  if (Platform.OS !== 'android' || channelReady) return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: translator(useLanguage.getState().language)('Nhắc thuốc'),
    importance: Notifications.AndroidImportance.HIGH,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
  });
  channelReady = true;
}

// Kết quả quyền của expo-notifications (PermissionResponse): granted và status ('granted' | 'denied' | 'undetermined').
const toState = (result: unknown): PermissionState => {
  const p = result as { granted: boolean; status: string };
  return p.granted ? 'granted' : p.status === 'undetermined' ? 'undetermined' : 'denied';
};

const ours = async () => (await Notifications.getAllScheduledNotificationsAsync()).filter((n) => n.identifier.startsWith(REMINDER_ID_PREFIX));

const payloadOf = (data: unknown): ReminderPayload | null => {
  const d = data as Partial<ReminderPayload> | null;
  return d && typeof d.profileId === 'string' && typeof d.scheduleId === 'string' && typeof d.occurrenceId === 'string'
    ? { profileId: d.profileId, scheduleId: d.scheduleId, occurrenceId: d.occurrenceId }
    : null;
};

export const expoNotificationPort: NotificationPort = {
  deviceName: () => (Platform.OS === 'ios' ? 'iPhone này' : 'Điện thoại Android này'),
  getPermission: async () => toState(await Notifications.getPermissionsAsync()),
  requestPermission: async () => {
    await ensureChannel();
    return toState(await Notifications.requestPermissionsAsync());
  },
  replaceAll: async (items: PlannedReminder[], content) => {
    await ensureChannel();
    await expoNotificationPort.cancelAll();
    const tr = translator(useLanguage.getState().language);
    let count = 0;
    for (const r of items) {
      const data: ReminderPayload = { profileId: r.profileId, scheduleId: r.scheduleId, occurrenceId: r.occurrenceId };
      await Notifications.scheduleNotificationAsync({
        identifier: r.id,
        content: { title: content.title, body: tr(content.body), data },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(r.fireAt), channelId: CHANNEL_ID },
      });
      count += 1;
    }
    return count;
  },
  cancelAll: async () => {
    for (const n of await ours()) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  },
  countScheduled: async () => (await ours()).length,
  onOpen: (handler) => {
    const open = (data: unknown) => {
      const p = payloadOf(data);
      if (p) handler(p);
    };
    const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification.request.content.data));
    // App được mở từ trạng thái tắt bằng một thông báo.
    const last = Notifications.getLastNotificationResponse();
    if (last) {
      open(last.notification.request.content.data);
      Notifications.clearLastNotificationResponse();
    }
    return () => sub.remove();
  },
};
