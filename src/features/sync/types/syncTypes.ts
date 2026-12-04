import type { DoseEventRequest } from '../../medication/types';
import type { CreateHealthRecordRequest } from '../../health/types';

/** Thao tác được lưu trên máy khi offline (prototype Flow 09: Ghi nhận thuốc, Ghi nhận sức khỏe). */
export type QueuedOpKind = 'DOSE_CONFIRM' | 'HEALTH_RECORD' | 'CARE_COMPLETE';

/**
 * QUEUED: chờ gửi. CONFLICT: server báo dữ liệu đã đổi (không ghi đè tự động, cần xem lại).
 * FAILED: server từ chối (không còn quyền, dữ liệu không hợp lệ...), cần bỏ hoặc làm lại.
 */
export type QueuedOpStatus = 'QUEUED' | 'CONFLICT' | 'FAILED';

export type DoseConfirmPayload = { occurrenceId: string; request: DoseEventRequest };
export type HealthRecordPayload = { request: CreateHealthRecordRequest };
/** Hoàn tất việc chăm sóc khi offline (Flow 11: người hiện hành hoàn tất được cả khi offline). */
export type CareCompletePayload = { taskId: string; expectedVersion: number };

export type QueuedOp = {
  /** Cũng là Idempotency-Key khi gửi: gửi lại bao nhiêu lần server cũng chỉ ghi một lần. */
  id: string;
  accountId: string;
  profileId: string;
  kind: QueuedOpKind;
  /** Cùng một ý định (ví dụ cùng lần dùng) thì không tạo thao tác thứ hai. */
  dedupeKey: string;
  createdAt: string;
  status: QueuedOpStatus;
  attempts: number;
  /** Lần gửi gần nhất bị timeout: server có thể đã nhận (gửi lại cùng khóa vẫn an toàn). */
  uncertain: boolean;
  errorCode?: string;
  payload: DoseConfirmPayload | HealthRecordPayload | CareCompletePayload;
};

export type NewQueuedOp = Pick<QueuedOp, 'accountId' | 'profileId' | 'kind' | 'dedupeKey' | 'payload'> & { id: string };

export type SubmitResult<T> = { status: 'SENT'; result: T } | { status: 'QUEUED'; op: QueuedOp };

export type SyncReport = {
  sent: number;
  /** Còn trong hàng đợi (chờ gửi, xung đột, bị từ chối). */
  remaining: number;
  conflicts: number;
  failed: number;
  /** Dừng vì không có kết nối. */
  offline: boolean;
  /** Dừng vì phiên đăng nhập hết hạn. */
  authRequired: boolean;
};
