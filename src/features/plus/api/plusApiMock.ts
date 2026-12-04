import { ApiError } from '../../../services/apiClient';
import { todayDateString } from '../../../utils/dateTime';
import type { EntitlementDto } from '../types';
import { PLUS_PRICE_VND, addMonths } from '../utils/plusMeta';
import type { PlusApi } from './plusApi';

const empty = (): EntitlementDto => ({ status: 'INACTIVE', transaction_ref: null, verified: false, renew: false, expires_on: null, price_vnd: PLUS_PRICE_VND, period: 'MONTHLY' });
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** Máy chủ giả lập: xác minh giao dịch cửa hàng, hủy gia hạn, khôi phục. Không có giao dịch tiền thật. */
export const plusMock = {
  state: empty(),
  seq: 1,
  byKey: new Map<string, EntitlementDto>(),
  reset() {
    this.state = empty();
    this.seq = 1;
    this.byKey.clear();
  },
};

const remembered = (key: string, fn: () => EntitlementDto): EntitlementDto => {
  const hit = plusMock.byKey.get(key);
  if (hit) return clone(hit);
  const r = fn();
  plusMock.byKey.set(key, clone(r));
  return r;
};

export const plusApiMock: PlusApi = {
  getEntitlement: async () => {
    const s = plusMock.state;
    // Hết kỳ đã thanh toán mà không gia hạn: quyền lợi hết hiệu lực.
    if ((s.status === 'ACTIVE' || s.status === 'CANCELLED') && s.expires_on && s.expires_on < todayDateString() && !s.renew) {
      plusMock.state = { ...s, status: 'INACTIVE', verified: false };
    }
    return clone(plusMock.state);
  },
  purchase: async (body, key) =>
    remembered(key, () => {
      const s = plusMock.state;
      if (!body.store_receipt.trim()) throw new ApiError('VALIDATION_FAILED', 422);
      if (s.status === 'PENDING' || (s.verified && (s.status === 'ACTIVE' || s.status === 'CANCELLED'))) throw new ApiError('RESOURCE_STATE_CONFLICT', 409); // đã có gói
      plusMock.state = { ...empty(), status: 'PENDING', transaction_ref: body.store_receipt };
      return clone(plusMock.state);
    }),
  // Kiểm tra trạng thái xác minh: bản mẫu cho giao dịch hợp lệ được xác minh ở lần kiểm tra đầu.
  verify: async () => {
    const s = plusMock.state;
    if (s.status === 'PENDING' && s.transaction_ref) plusMock.state = { ...s, status: 'ACTIVE', verified: true, renew: true, expires_on: addMonths(todayDateString(), 1) };
    return clone(plusMock.state);
  },
  cancelRenewal: async (key) =>
    remembered(key, () => {
      const s = plusMock.state;
      if (!s.verified) throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      // Hủy gia hạn không mất quyền lợi trong kỳ đã thanh toán và không tự tạo hoàn tiền.
      plusMock.state = { ...s, renew: false, status: 'CANCELLED' };
      return clone(plusMock.state);
    }),
  restore: async (body, key) =>
    remembered(key, () => {
      const receipt = body.store_receipt.trim();
      if (!receipt) throw new ApiError('VALIDATION_FAILED', 422);
      const result = body.simulated_store_result ?? 'found';
      if (result === 'found') plusMock.state = { status: 'ACTIVE', transaction_ref: receipt, verified: true, renew: true, expires_on: addMonths(todayDateString(), 1), price_vnd: PLUS_PRICE_VND, period: 'MONTHLY' };
      else if (result === 'revoked') plusMock.state = { ...empty(), status: 'REFUNDED', transaction_ref: receipt };
      else plusMock.state = { ...empty() };
      return clone(plusMock.state);
    }),
};
