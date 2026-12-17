import { scheduleApi } from '../api/medicationApi';
import { dateString, mockState } from '../api/mockDb';

/** Back-end chỉ có lịch thuốc, chưa có API "Hôm nay" và lần dùng. */
export async function syncSchedules(profileId: string): Promise<void> {
  const { items } = await scheduleApi.listSchedules(profileId);
  mockState.schedules = [
    ...mockState.schedules.filter((s) => s.profile_id !== profileId),
    ...items.map((s) => ({
      ...s,
      profile_id: profileId,
      stopped_on: s.status === 'STOPPED' ? (s.effective_at?.slice(0, 10) ?? dateString()) : undefined,
    })),
  ];
}
