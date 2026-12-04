import type { QueuedOp, QueuedOpKind, QueuedOpStatus } from '../types';

export const OP_LABEL: Record<QueuedOpKind, string> = { DOSE_CONFIRM: 'Ghi nhận thuốc', HEALTH_RECORD: 'Ghi nhận sức khỏe', CARE_COMPLETE: 'Hoàn tất việc chăm sóc' };
export const OP_STATUS_LABEL: Record<QueuedOpStatus, string> = { QUEUED: 'Chờ gửi', CONFLICT: 'Cần xem lại', FAILED: 'Không gửi được' };

/** Mã ngắn để người dùng đối chiếu (không phải mã bí mật). */
export const shortOpId = (id: string) => id.replace(/-/g, '').slice(0, 8).toUpperCase();

export function opSubtitle(op: QueuedOp): string {
  const base = `${shortOpId(op.id)} · Đã lưu trên máy`;
  if (op.status === 'CONFLICT') return `${base} · Bản nguồn đã đổi`;
  if (op.status === 'FAILED') return `${base} · Máy chủ từ chối`;
  return op.uncertain ? `${base} · Có thể đã được máy chủ nhận` : base;
}

/** Đếm các thao tác cần chú ý trước khi đăng xuất (mọi trạng thái còn trong hàng đợi). */
export const pendingCount = (ops: QueuedOp[]) => ops.length;
