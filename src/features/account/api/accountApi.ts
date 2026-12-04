import { apiClient, type RequestOptions } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import type { DeleteAccountRequest, DeletionRequestDto } from '../types';

/**
 * Xóa tài khoản. Backend CHƯA có hợp đồng này; đây là giả định (xem docs/account-api-assumptions.md):
 * - POST /account/deletion-requests (Bearer, Idempotency-Key) → 202 DeletionRequestDto: tiếp nhận yêu cầu, khóa phiên khi hợp lệ;
 * - GET  /account/deletion-requests/{id} (KHÔNG cần Bearer: mã yêu cầu là kênh theo dõi sau khi phiên bị khóa).
 */
export type AccountApi = {
  requestDeletion: (body: DeleteAccountRequest, key: string) => Promise<DeletionRequestDto>;
  getDeletion: (requestId: string) => Promise<DeletionRequestDto>;
};

const session = async (extra: RequestOptions = {}): Promise<RequestOptions> => ({ requiresAuth: true, accessToken: await tokenStorageService.getAccessToken(), ...extra });

export const accountApi: AccountApi = {
  requestDeletion: async (body, key) => apiClient.post('/account/deletion-requests', body, await session({ idempotencyKey: key })),
  getDeletion: async (requestId) => apiClient.get(`/account/deletion-requests/${encodeURIComponent(requestId)}`),
};
