import { apiClient, type RequestOptions } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import type { EntitlementDto, PurchaseRequest, RestoreRequest } from '../types';

/**
 * Quyền lợi Family Plus. Backend CHƯA có hợp đồng này; đây là giả định (xem docs/plus-api-assumptions.md).
 * Server là nơi xác minh giao dịch cửa hàng; app không tự cấp quyền lợi.
 */
export type PlusApi = {
  getEntitlement: () => Promise<EntitlementDto>;
  purchase: (body: PurchaseRequest, key: string) => Promise<EntitlementDto>;
  verify: () => Promise<EntitlementDto>;
  cancelRenewal: (key: string) => Promise<EntitlementDto>;
  restore: (body: RestoreRequest, key: string) => Promise<EntitlementDto>;
};

const BASE = '/account/family-plus';
const session = async (extra: RequestOptions = {}): Promise<RequestOptions> => ({ requiresAuth: true, accessToken: await tokenStorageService.getAccessToken(), ...extra });

export const plusApi: PlusApi = {
  getEntitlement: async () => apiClient.get(BASE, await session()),
  purchase: async (body, key) => apiClient.post(`${BASE}/purchases`, body, await session({ idempotencyKey: key })),
  verify: async () => apiClient.post(`${BASE}/verify`, {}, await session({ idempotencyKey: undefined })),
  cancelRenewal: async (key) => apiClient.post(`${BASE}/cancel-renewal`, {}, await session({ idempotencyKey: key })),
  restore: async (body, key) => apiClient.post(`${BASE}/restore`, { store_receipt: body.store_receipt }, await session({ idempotencyKey: key })),
};
