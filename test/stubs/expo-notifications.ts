// Stub của expo-notifications cho kiểm thử trên Node (không có thông báo thật).
export const setNotificationHandler = () => undefined;
export const setNotificationChannelAsync = async () => undefined;
export const AndroidImportance = { HIGH: 4 };
export const AndroidNotificationVisibility = { PRIVATE: 0 };
export const SchedulableTriggerInputTypes = { DATE: 'date' };
export const getPermissionsAsync = async () => ({ granted: false, status: 'undetermined' });
export const requestPermissionsAsync = async () => ({ granted: false, status: 'denied' });
export const getAllScheduledNotificationsAsync = async () => [] as { identifier: string }[];
export const cancelScheduledNotificationAsync = async () => undefined;
export const scheduleNotificationAsync = async () => 'id';
export const addNotificationResponseReceivedListener = () => ({ remove: () => undefined });
export const getLastNotificationResponse = () => null;
export const clearLastNotificationResponse = () => undefined;
