import { ApiError } from '../../../services/apiClient';
import type { DeletionRequestDto, DeletionStoreKey } from '../types';
import type { AccountApi } from './accountApi';

const ORDER: DeletionStoreKey[] = ['profile', 'health', 'files'];

/** Trạng thái mock. Mỗi lần kiểm tra, bộ phận riêng tư (OPS-04 của prototype) xử lý thêm một kho dữ liệu. */
export const accountMock = {
  jobs: new Map<string, DeletionRequestDto>(),
  byKey: new Map<string, string>(),
  seq: 1,
  reset() {
    this.jobs.clear();
    this.byKey.clear();
    this.seq = 1;
  },
};

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export const accountApiMock: AccountApi = {
  requestDeletion: async (body, key) => {
    if (body.confirmation !== 'XOA') throw new ApiError('VALIDATION_FAILED', 422, { fields: { confirmation: 'INVALID' } });
    const existing = accountMock.byKey.get(key);
    if (existing) return clone(accountMock.jobs.get(existing) as DeletionRequestDto); // cùng khóa: trả lại kết quả cũ
    const id = `DEL-${String(accountMock.seq++).padStart(3, '0')}`;
    const now = new Date().toISOString();
    const job: DeletionRequestDto = { request_id: id, status: 'PROCESSING', stores: { profile: false, health: false, files: false }, received_at: now, updated_at: now };
    accountMock.jobs.set(id, job);
    accountMock.byKey.set(key, id);
    return clone(job);
  },
  getDeletion: async (requestId) => {
    const job = accountMock.jobs.get(requestId);
    if (!job) throw new ApiError('RESOURCE_NOT_FOUND', 404);
    const next = ORDER.find((k) => !job.stores[k]);
    if (next) {
      job.stores[next] = true;
      job.updated_at = new Date().toISOString();
    }
    if (ORDER.every((k) => job.stores[k])) job.status = 'COMPLETE';
    return clone(job);
  },
};
