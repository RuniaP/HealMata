// Family Plus và khôi phục gói (prototype Flow 13).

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
  simulated_store_result?: StoreResult;
};
export type StoreResult = 'found' | 'missing' | 'revoked';
