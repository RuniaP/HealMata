import { apiClient } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import { healthRecordCount } from '../../health/api/mockDb';
import { occurrencesFor } from '../../medication/api/mockDb';
import type { TodayResponse } from '../types';

export type TodayApi = { getToday: (profileId: string, date: string) => Promise<TodayResponse> };

export const todayApi: TodayApi = {
  getToday: async (profileId, date) =>
    apiClient.get<TodayResponse>(`/profiles/${encodeURIComponent(profileId)}/today`, {
      requiresAuth: true,
      accessToken: await tokenStorageService.getAccessToken(),
      query: { date },
    }),
};

// Dữ liệu giả lập tính từ cùng cơ sở dữ liệu mẫu với tab Thuốc, nên tạo lịch hoặc ghi nhận ở tab Thuốc sẽ hiện ở Hôm nay.
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const todayApiMock: TodayApi = {
  async getToday(profileId, date) {
    await wait(300);
    const occurrences = occurrencesFor(profileId, date);
    return {
      profile_id: profileId,
      date,
      timezone: occurrences[0]?.timezone ?? 'Asia/Ho_Chi_Minh',
      occurrences: occurrences.map((o) => ({
        occurrence_id: o.occurrence_id,
        schedule_id: o.schedule_id,
        medication_name: o.medication_name,
        instructions: o.instructions,
        scheduled_at: o.scheduled_at,
        report_status: o.status === 'CONFIRMED' ? 'CONFIRMED' : 'NOT_REPORTED',
        version: o.version,
      })),
      health_record_count: healthRecordCount(profileId),
      reminders_enabled: false,
    };
  },
};
