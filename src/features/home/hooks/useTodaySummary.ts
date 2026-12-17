import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useAuthStore } from '../../auth';
import { GROUP_BACKEND, shouldMock } from '../../auth/utils/demoConfig';
import { toAuthErrorMessage } from '../../auth/utils/authErrorMapper';
import { formatTimeInZone, todayDateString } from '../../../utils/dateTime';
import { getGroupToday } from '../../medication/api/groupDoseApi';
import { todayApi, todayApiMock } from '../api';
import type { TodayResponse, TodaySummary } from '../types';

const group: typeof todayApi = {
  getToday: async (profileId, date) => {
    const res = await getGroupToday(profileId, date);
    const base = await todayApiMock.getToday(profileId, date); // số ghi nhận sức khỏe chưa nối API
    return { ...base, date: res.date, timezone: res.timezone, occurrences: res.items };
  },
};
const api = shouldMock('today') ? todayApiMock : GROUP_BACKEND ? group : todayApi;

const toSummary = (res: TodayResponse): TodaySummary => ({
  doses: res.occurrences.map((o) => ({
    id: o.occurrence_id,
    name: o.medication_name,
    time: formatTimeInZone(o.scheduled_at, res.timezone),
    instruction: o.instructions ?? '',
    confirmed: o.report_status === 'CONFIRMED',
  })),
  healthRecordCount: res.health_record_count,
  remindersEnabled: res.reminders_enabled,
});

type State = { status: 'loading' | 'ready' | 'error'; data: TodaySummary | null; forProfile: string | null; error: string | null };
const EMPTY: TodaySummary = { doses: [], healthRecordCount: 0, remindersEnabled: false };

/** Dữ liệu màn Hôm nay của hồ sơ đang dùng (GET /profiles/{profileId}/today). */
export function useTodaySummary() {
  const profileId = useAuthStore((s) => s.currentUser?.activeProfileId ?? null);
  const [state, setState] = useState<State>({ status: 'loading', data: null, forProfile: null, error: null });
  const latestProfile = useRef(profileId);
  latestProfile.current = profileId;

  const load = useCallback(async () => {
    if (!profileId) return setState({ status: 'ready', data: EMPTY, forProfile: null, error: null });
    setState((s) => ({ status: 'loading', data: s.forProfile === profileId ? s.data : null, forProfile: s.forProfile, error: null }));
    try {
      const res = await api.getToday(profileId, todayDateString());
      // Chỉ áp dụng phản hồi nếu hồ sơ hiện hành vẫn khớp (đã đổi hồ sơ hoặc đăng xuất thì bỏ).
      if (latestProfile.current !== profileId) return;
      setState({ status: 'ready', data: toSummary(res), forProfile: profileId, error: null });
    } catch (e) {
      if (latestProfile.current !== profileId) return;
      setState({ status: 'error', data: null, forProfile: profileId, error: toAuthErrorMessage(e) });
    }
  }, [profileId]);

  // Tải lại mỗi khi quay về màn Hôm nay (ví dụ vừa tạo lịch hoặc ghi nhận ở tab Thuốc, hoặc vừa đổi hồ sơ).
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { status: state.status, data: state.data, error: state.error, refresh: load };
}
