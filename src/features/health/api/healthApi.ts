import { apiClient, createIdempotencyKey, type RequestOptions } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import type {
  AmendHealthRecordRequest,
  CreateHealthRecordRequest,
  HealthRecordDto,
  HealthRecordListResponse,
} from '../types';

export type HealthApi = {
  listRecords: (profileId: string, from: string, to: string) => Promise<HealthRecordListResponse>;
  getRecord: (profileId: string, recordId: string) => Promise<HealthRecordDto>;
  createRecord: (profileId: string, body: CreateHealthRecordRequest, key?: string) => Promise<HealthRecordDto>;
  amendRecord: (profileId: string, recordId: string, body: AmendHealthRecordRequest, key?: string) => Promise<HealthRecordDto>;
};

const base = (p: string) => `/profiles/${encodeURIComponent(p)}/health-records`;
const session = async (extra: RequestOptions = {}): Promise<RequestOptions> => ({
  requiresAuth: true,
  accessToken: await tokenStorageService.getAccessToken(),
  ...extra,
});
const write = (key?: string) => session({ idempotencyKey: key ?? createIdempotencyKey() });

// ĐƯỜNG DẪN LÀ GIẢ ĐỊNH: handoff chưa có hợp đồng API cho Flow 04. Cần đối chiếu khi backend chốt.
export const healthApi: HealthApi = {
  listRecords: async (p, from, to) => apiClient.get(base(p), await session({ query: { from, to } })),
  getRecord: async (p, id) => apiClient.get(`${base(p)}/${encodeURIComponent(id)}`, await session()),
  createRecord: async (p, body, key) => apiClient.post(base(p), body, await write(key)),
  amendRecord: async (p, id, body, key) => apiClient.post(`${base(p)}/${encodeURIComponent(id)}/revisions`, body, await write(key)),
};
