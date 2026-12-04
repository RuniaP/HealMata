import { apiClient, type RequestOptions } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import type {
  CareCandidatesResponse,
  CareTaskDto,
  CareTaskListResponse,
  CareVersioned,
  CreateCareTaskRequest,
  HandoffRequest,
  ReassignRequest,
} from '../types';

/**
 * Việc chăm sóc và bàn giao. Backend CHƯA có hợp đồng này; đây là giả định (xem docs/care-api-assumptions.md).
 * Lệnh ghi cần Bearer, Idempotency-Key và expected_version (OCC), giống Flow 02.
 */
export type CareApi = {
  listTasks: (profileId: string) => Promise<CareTaskListResponse>;
  getTask: (profileId: string, taskId: string) => Promise<CareTaskDto>;
  listCandidates: (profileId: string) => Promise<CareCandidatesResponse>;
  createTask: (profileId: string, body: CreateCareTaskRequest, key: string) => Promise<CareTaskDto>;
  acceptTask: (profileId: string, taskId: string, body: CareVersioned, key: string) => Promise<CareTaskDto>;
  declineTask: (profileId: string, taskId: string, body: CareVersioned, key: string) => Promise<CareTaskDto>;
  completeTask: (profileId: string, taskId: string, body: CareVersioned, key: string) => Promise<CareTaskDto>;
  cancelTask: (profileId: string, taskId: string, body: CareVersioned, key: string) => Promise<CareTaskDto>;
  requestHandoff: (profileId: string, taskId: string, body: HandoffRequest, key: string) => Promise<CareTaskDto>;
  acceptHandoff: (profileId: string, taskId: string, body: CareVersioned, key: string) => Promise<CareTaskDto>;
  declineHandoff: (profileId: string, taskId: string, body: CareVersioned, key: string) => Promise<CareTaskDto>;
  reassignTask: (profileId: string, taskId: string, body: ReassignRequest, key: string) => Promise<CareTaskDto>;
};

const base = (p: string) => `/profiles/${encodeURIComponent(p)}/care-tasks`;
const task = (p: string, id: string) => `${base(p)}/${encodeURIComponent(id)}`;
const session = async (extra: RequestOptions = {}): Promise<RequestOptions> => ({ requiresAuth: true, accessToken: await tokenStorageService.getAccessToken(), ...extra });
const write = async (key: string) => session({ idempotencyKey: key });

export const careApi: CareApi = {
  listTasks: async (p) => apiClient.get(base(p), await session()),
  getTask: async (p, id) => apiClient.get(task(p, id), await session()),
  listCandidates: async (p) => apiClient.get(`/profiles/${encodeURIComponent(p)}/care-candidates`, await session()),
  createTask: async (p, body, key) => apiClient.post(base(p), body, await write(key)),
  acceptTask: async (p, id, body, key) => apiClient.post(`${task(p, id)}/accept`, body, await write(key)),
  declineTask: async (p, id, body, key) => apiClient.post(`${task(p, id)}/decline`, body, await write(key)),
  completeTask: async (p, id, body, key) => apiClient.post(`${task(p, id)}/complete`, body, await write(key)),
  cancelTask: async (p, id, body, key) => apiClient.post(`${task(p, id)}/cancel`, body, await write(key)),
  requestHandoff: async (p, id, body, key) => apiClient.post(`${task(p, id)}/handoff`, body, await write(key)),
  acceptHandoff: async (p, id, body, key) => apiClient.post(`${task(p, id)}/handoff/accept`, body, await write(key)),
  declineHandoff: async (p, id, body, key) => apiClient.post(`${task(p, id)}/handoff/decline`, body, await write(key)),
  reassignTask: async (p, id, body, key) => apiClient.post(`${task(p, id)}/reassign`, body, await write(key)),
};
