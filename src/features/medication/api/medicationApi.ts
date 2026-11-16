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
// Lệnh ghi luôn gửi Idempotency-Key (chính là operation_id phía server). Cùng một ý định thì dùng lại cùng khóa.
const write = (key?: string) => session({ idempotencyKey: key ?? createIdempotencyKey() });

// Đường dẫn theo Backend Handoff mục 05 · Flow 02–03.
export const medicationApi: MedicationApi = {
  listSchedules: async (p) => apiClient.get(`${base(p)}/medication-schedules`, await session()),
  getSchedule: async (p, id) => apiClient.get(`${base(p)}/medication-schedules/${encodeURIComponent(id)}`, await session()),
  createSchedule: async (p, body, key) => apiClient.post(`${base(p)}/medication-schedules`, body, await write(key)),
  updateSchedule: async (p, id, body, key) =>
    apiClient.patch(`${base(p)}/medication-schedules/${encodeURIComponent(id)}`, body, await write(key)),
  stopSchedule: async (p, id, body, key) =>
    apiClient.post(`${base(p)}/medication-schedules/${encodeURIComponent(id)}/stop`, body, await write(key)),
  getDoseOccurrence: async (p, id) => apiClient.get(`${base(p)}/dose-occurrences/${encodeURIComponent(id)}`, await session()),
  reportDoseEvent: async (p, id, body, key) =>
    apiClient.post(`${base(p)}/dose-occurrences/${encodeURIComponent(id)}/events`, body, await write(key)),
  getDoseHistory: async (p, from, to) =>
    apiClient.get(`${base(p)}/dose-history`, await session({ query: { from, to } })),
};
