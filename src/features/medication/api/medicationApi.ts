import { apiClient, createIdempotencyKey, type RequestOptions } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import type {
  CreateScheduleRequest,
  DoseEventRequest,
  DoseEventResponse,
  DoseHistoryResponse,
  DoseOccurrenceDto,
  ScheduleDto,
  ScheduleListResponse,
  ScheduleWriteResponse,
  StopScheduleRequest,
  UpdateScheduleRequest,
} from '../types';
import {
  recurrenceToBackend,
  scheduleFromBackend,
  type BackendSchedule,
  type BackendScheduleList,
} from '../utils/scheduleMapper';

export type MedicationApi = {
  listSchedules: (profileId: string) => Promise<ScheduleListResponse>;
  getSchedule: (profileId: string, scheduleId: string) => Promise<ScheduleDto>;
  createSchedule: (profileId: string, body: CreateScheduleRequest, key?: string) => Promise<ScheduleWriteResponse>;
  updateSchedule: (profileId: string, scheduleId: string, body: UpdateScheduleRequest, key?: string) => Promise<ScheduleWriteResponse>;
  stopSchedule: (profileId: string, scheduleId: string, body: StopScheduleRequest, key?: string) => Promise<ScheduleWriteResponse>;
  getDoseOccurrence: (profileId: string, occurrenceId: string) => Promise<DoseOccurrenceDto>;
  reportDoseEvent: (profileId: string, occurrenceId: string, body: DoseEventRequest, key?: string) => Promise<DoseEventResponse>;
  getDoseHistory: (profileId: string, from: string, to: string) => Promise<DoseHistoryResponse>;
};

const base = (profileId: string) => `/profiles/${encodeURIComponent(profileId)}`;
const session = async (extra: RequestOptions = {}): Promise<RequestOptions> => ({
  requiresAuth: true,
  accessToken: await tokenStorageService.getAccessToken(),
  ...extra,
});
// Lệnh ghi luôn gửi Idempotency-Key (UUID v4). Cùng một ý định thì dùng lại cùng khóa.
const write = (key?: string) => session({ idempotencyKey: key ?? createIdempotencyKey() });

const PAGE_LIMIT = 100; // tối đa backend cho phép
const MAX_PAGES = 10;

/** Các API lịch thuốc của backend thật (Flow 02). Lần dùng, ghi nhận "Đã uống", lịch sử: backend chưa có nên không nằm ở đây. */
export type ScheduleApi = Pick<MedicationApi, 'listSchedules' | 'getSchedule' | 'createSchedule' | 'updateSchedule' | 'stopSchedule'>;

export const scheduleApi: ScheduleApi = {
  // GET ...?page&limit: gom hết các trang (mỗi hồ sơ có ít lịch) rồi trả một danh sách.
  listSchedules: async (p) => {
    const items: ScheduleDto[] = [];
    for (let page = 1; page <= MAX_PAGES; page += 1) {
      const res = await apiClient.get<BackendScheduleList>(
        `${base(p)}/medication-schedules`,
        await session({ query: { page, limit: PAGE_LIMIT } }),
      );
      items.push(...(res.items ?? []).map(scheduleFromBackend));
      if (!res.pagination?.has_more) break;
    }
    return { items, next_cursor: null };
  },

  getSchedule: async (p, id) =>
    scheduleFromBackend(await apiClient.get<BackendSchedule>(`${base(p)}/medication-schedules/${encodeURIComponent(id)}`, await session())),

  // Response ghi chỉ là tóm tắt thao tác (operation_id, version, status...): màn hình tải lại chi tiết bằng GET.
  createSchedule: async (p, body, key) =>
    apiClient.post(
      `${base(p)}/medication-schedules`,
      { ...body, recurrence: recurrenceToBackend(body.recurrence) },
      await write(key),
    ),

  updateSchedule: async (p, id, body, key) =>
    apiClient.patch(
      `${base(p)}/medication-schedules/${encodeURIComponent(id)}`,
      { ...body, ...(body.recurrence ? { recurrence: recurrenceToBackend(body.recurrence) } : {}) },
      await write(key),
    ),

  stopSchedule: async (p, id, body, key) =>
    apiClient.post(`${base(p)}/medication-schedules/${encodeURIComponent(id)}/stop`, body, await write(key)),
};

// Giả định (backend chưa có, theo kiểu Flow 02): giữ để nối khi backend bổ sung.
export const medicationApi: MedicationApi = {
  ...scheduleApi,
  getDoseOccurrence: async (p, id) => apiClient.get(`${base(p)}/dose-occurrences/${encodeURIComponent(id)}`, await session()),
  reportDoseEvent: async (p, id, body, key) =>
    apiClient.post(`${base(p)}/dose-occurrences/${encodeURIComponent(id)}/events`, body, await write(key)),
  getDoseHistory: async (p, from, to) => apiClient.get(`${base(p)}/dose-history`, await session({ query: { from, to } })),
};
