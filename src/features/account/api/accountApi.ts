import { apiClient, type RequestOptions } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import type { DeleteAccountRequest, DeletionRequestDto } from '../types';

/** Xóa tài khoản. */
export type AccountApi = {
  requestDeletion: (body: DeleteAccountRequest, key: string) => Promise<DeletionRequestDto>;
  getDeletion: (requestId: string) => Promise<DeletionRequestDto>;
};

const session = async (extra: RequestOptions = {}): Promise<RequestOptions> => ({ requiresAuth: true, accessToken: await tokenStorageService.getAccessToken(), ...extra });

export const accountApi: AccountApi = {
  requestDeletion: async (body, key) => apiClient.post('/account/deletion-requests', body, await session({ idempotencyKey: key })),
  getDeletion: async (requestId) => apiClient.get(`/account/deletion-requests/${encodeURIComponent(requestId)}`),
};
