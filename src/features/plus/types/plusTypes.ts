// Family Plus và khôi phục gói (prototype Flow 13). Backend chưa có hợp đồng: xem docs/plus-api-assumptions.md.

export type PlusStatus = 'INACTIVE' | 'PENDING' | 'ACTIVE' | 'CANCELLED' | 'REFUNDED';

export type EntitlementDto = {
  status: PlusStatus;
  /** Tham chiếu giao dịch cửa hàng. */
  transaction_ref: string | null;
  /** Quyền lợi đã được server xác minh và đang được dùng. */
  verified: boolean;
  /** Gia hạn tự động đang bật. */
  renew: boolean;
  /** Dùng được đến hết ngày này (YYYY-MM-DD). */
  expires_on: string | null;
  price_vnd: number;
  period: 'MONTHLY';
};

export type PurchaseRequest = { store_receipt: string };
export type RestoreRequest = {
  store_receipt: string;
  /** Chỉ bản giả lập: kết quả cửa hàng để thử. Backend thật bỏ qua. */
  simulated_store_result?: StoreResult;
};
export type StoreResult = 'found' | 'missing' | 'revoked';
