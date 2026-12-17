import { ApiError, CLIENT_ERROR } from '../../../services/apiClient';
import type { NewQueuedOp, QueuedOp, QueuedOpKind, SubmitResult, SyncReport } from '../types';
import type { SyncStorage } from './syncStorage';

/** Số thao tác tối đa lưu trên máy cho một tài khoản (kho bảo mật có giới hạn). */
export const MAX_QUEUED_OPS = 30;
/** Gặp lỗi máy chủ (5xx) quá số lần này thì đánh dấu không gửi được. */
export const MAX_SERVER_ERROR_ATTEMPTS = 5;

export type SyncDeps = {
  storage: SyncStorage;
  /** Gửi một thao tác lên server, dùng chính op.id làm Idempotency-Key. */
  senders: Record<QueuedOpKind, (op: QueuedOp) => Promise<unknown>>;
  /** Đang biết là offline (mất mạng hoặc đang giả lập): không gọi server. */
  isOffline: () => boolean;
  now?: () => Date;
};

export class QueueFullError extends Error {
  constructor() {
    super('QUEUE_FULL');
  }
}

/** Hàng đợi thao tác offline và đồng bộ (prototype Flow 09). */
export function createSyncService(deps: SyncDeps) {
  const { storage, senders } = deps;
  const now = () => (deps.now ? deps.now() : new Date());
  const syncing = new Map<string, Promise<SyncReport>>();

  const list = (accountId: string) => storage.list(accountId);

  async function enqueue(op: NewQueuedOp, uncertain = false): Promise<QueuedOp> {
    const existing = (await storage.list(op.accountId)).find((o) => o.id === op.id || (o.dedupeKey === op.dedupeKey && o.status !== 'FAILED'));
    if (existing) return existing; // cùng ý định: giữ thao tác cũ, không tạo bản thứ hai
    if ((await storage.list(op.accountId)).length >= MAX_QUEUED_OPS) throw new QueueFullError();
    const entry: QueuedOp = { ...op, createdAt: now().toISOString(), status: 'QUEUED', attempts: 0, uncertain };
    await storage.put(entry);
    return entry;
  }

  /** Gửi ngay nếu có mạng; offline hoặc lỗi mạng/timeout thì lưu vào hàng đợi. */
  async function submit<T>(op: NewQueuedOp, send: () => Promise<T>): Promise<SubmitResult<T>> {
    if (deps.isOffline()) return { status: 'QUEUED', op: await enqueue(op) };
    try {
      return { status: 'SENT', result: await send() };
    } catch (error) {
      if (error instanceof ApiError && error.isClientError) {
        return { status: 'QUEUED', op: await enqueue(op, error.code === CLIENT_ERROR.timeout) };
      }
      throw error;
    }
  }

  async function mark(op: QueuedOp, patch: Partial<QueuedOp>) {
    await storage.put({ ...op, ...patch });
  }

  async function run(accountId: string): Promise<SyncReport> {
    const report: SyncReport = { sent: 0, remaining: 0, conflicts: 0, failed: 0, offline: false, authRequired: false };
    const ops = (await storage.list(accountId)).filter((o) => o.status === 'QUEUED');
    for (const op of ops) {
      if (deps.isOffline()) {
        report.offline = true;
        break;
      }
      try {
        await senders[op.kind](op);
        await storage.remove(accountId, op.id);
        report.sent += 1;
      } catch (error) {
        if (!(error instanceof ApiError)) {
          await mark(op, { attempts: op.attempts + 1 });
          break;
        }
        if (error.isClientError) {
          await mark(op, { attempts: op.attempts + 1, uncertain: op.uncertain || error.code === CLIENT_ERROR.timeout });
          report.offline = true;
          break;
        }
        if (error.httpStatus === 401) {
          report.authRequired = true;
          break;
        }
        if (error.httpStatus === 409) {
          await mark(op, { status: 'CONFLICT', errorCode: error.code, attempts: op.attempts + 1 });
          continue;
        }
        if (error.httpStatus !== undefined && error.httpStatus >= 500) {
          const attempts = op.attempts + 1;
          await mark(op, attempts >= MAX_SERVER_ERROR_ATTEMPTS ? { status: 'FAILED', errorCode: error.code, attempts } : { attempts, errorCode: error.code });
          break; // máy chủ đang lỗi: không gửi dồn các thao tác sau
        }
        // 403, 404, 422...: server từ chối rõ ràng
        await mark(op, { status: 'FAILED', errorCode: error.code, attempts: op.attempts + 1 });
      }
    }
    const left = await storage.list(accountId);
    report.remaining = left.length;
    report.conflicts = left.filter((o) => o.status === 'CONFLICT').length;
    report.failed = left.filter((o) => o.status === 'FAILED').length;
    return report;
  }

  /** Đồng bộ các thao tác chờ của MỘT tài khoản. */
  function syncNow(accountId: string): Promise<SyncReport> {
    const running = syncing.get(accountId);
    if (running) return running;
    const p = run(accountId).finally(() => syncing.delete(accountId));
    syncing.set(accountId, p);
    return p;
  }

  const remove = (accountId: string, id: string) => storage.remove(accountId, id);
  async function removeAll(accountId: string) {
    for (const op of await storage.list(accountId)) await storage.remove(accountId, op.id);
  }

  return { list, enqueue, submit, syncNow, remove, removeAll };
}

export type SyncService = ReturnType<typeof createSyncService>;
