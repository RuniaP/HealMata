import { ApiError } from '../../../services/apiClient';
import { useAuthStore } from '../../auth/stores/authStore';
import { QueueFullError } from './createSyncService';
import { syncService } from './syncService';
import { useSyncStore } from '../stores/syncStore';
import type { NewQueuedOp, SubmitResult } from '../types';

/**
 * Ghi dữ liệu có hỗ trợ offline: gửi ngay nếu có mạng, mất mạng thì lưu trên máy chờ đồng bộ.
 * Dùng cho Ghi nhận thuốc và Ghi nhận sức khỏe của hồ sơ của chính mình. Lỗi do server từ chối được ném lại như thường.
 */
export async function queuedWrite<T>(op: Omit<NewQueuedOp, 'accountId'>, send: () => Promise<T>): Promise<SubmitResult<T>> {
  const accountId = useAuthStore.getState().currentUser?.accountId;
  if (!accountId) return { status: 'SENT', result: await send() };
  try {
    const result = await syncService.submit({ ...op, accountId }, send);
    if (result.status === 'QUEUED') await useSyncStore.getState().load();
    return result;
  } catch (e) {
    if (e instanceof QueueFullError) throw new ApiError('QUEUE_FULL', 507); // quá nhiều thao tác chờ trên máy
    throw e;
  }
}
