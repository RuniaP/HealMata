import { apiClient, type RequestOptions } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import type { AppealRequest, CaseDto, CreateCaseRequest, SupplementRequest } from '../types';

/** Phản ánh, hỗ trợ và kháng nghị (Flow 17). Backend CHƯA có hợp đồng này; đây là giả định. Lệnh ghi có Idempotency-Key. */
export type SupportApi = {
  listCases: () => Promise<{ items: CaseDto[] }>;
  getCase: (caseId: string) => Promise<CaseDto>;
  createCase: (body: CreateCaseRequest, key: string) => Promise<CaseDto>;
  supplement: (caseId: string, body: SupplementRequest, key: string) => Promise<CaseDto>;
  appeal: (caseId: string, body: AppealRequest, key: string) => Promise<CaseDto>;
};

const session = async (extra: RequestOptions = {}): Promise<RequestOptions> => ({ requiresAuth: true, accessToken: await tokenStorageService.getAccessToken(), ...extra });
const id = encodeURIComponent;

export const supportApi: SupportApi = {
  listCases: async () => apiClient.get('/cases', await session()),
  getCase: async (caseId) => apiClient.get(`/cases/${id(caseId)}`, await session()),
  createCase: async (body, key) => apiClient.post('/cases', body, await session({ idempotencyKey: key })),
  supplement: async (caseId, body, key) => apiClient.post(`/cases/${id(caseId)}/supplements`, body, await session({ idempotencyKey: key })),
  appeal: async (caseId, body, key) => apiClient.post(`/cases/${id(caseId)}/appeals`, body, await session({ idempotencyKey: key })),
};
