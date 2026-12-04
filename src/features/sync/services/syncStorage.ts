import * as SecureStore from 'expo-secure-store';
import type { QueuedOp } from '../types';

/**
 * Kho lưu thao tác chờ gửi, tách theo tài khoản. Mỗi thao tác một khóa riêng (kho bảo mật giới hạn kích thước mỗi giá trị)
 * cùng một khóa chỉ mục. Thao tác chứa dữ liệu sức khỏe nên dùng kho bảo mật, không dùng kho thường.
 */
export type SyncStorage = {
  list: (accountId: string) => Promise<QueuedOp[]>;
  put: (op: QueuedOp) => Promise<void>;
  remove: (accountId: string, id: string) => Promise<void>;
};

const safe = (s: string) => s.replace(/[^A-Za-z0-9._-]/g, '_');
const indexKey = (acc: string) => `healmata.sync.${safe(acc)}.idx`;
const opKey = (acc: string, id: string) => `healmata.sync.${safe(acc)}.op.${safe(id)}`;

async function readIndex(acc: string): Promise<string[]> {
  try {
    const raw = await SecureStore.getItemAsync(indexKey(acc));
    const v = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const secureSyncStorage: SyncStorage = {
  list: async (accountId) => {
    const ids = await readIndex(accountId);
    const ops: QueuedOp[] = [];
    for (const id of ids) {
      try {
        const raw = await SecureStore.getItemAsync(opKey(accountId, id));
        if (raw) ops.push(JSON.parse(raw) as QueuedOp);
      } catch {
        // thao tác hỏng: bỏ qua, không làm hỏng cả hàng đợi
      }
    }
    return ops.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  },
  put: async (op) => {
    await SecureStore.setItemAsync(opKey(op.accountId, op.id), JSON.stringify(op));
    const ids = await readIndex(op.accountId);
    if (!ids.includes(op.id)) await SecureStore.setItemAsync(indexKey(op.accountId), JSON.stringify([...ids, op.id]));
  },
  remove: async (accountId, id) => {
    await SecureStore.deleteItemAsync(opKey(accountId, id));
    const ids = await readIndex(accountId);
    await SecureStore.setItemAsync(indexKey(accountId), JSON.stringify(ids.filter((x) => x !== id)));
  },
};

/** Kho trong bộ nhớ, dùng cho kiểm thử. */
export function createMemorySyncStorage(): SyncStorage {
  const byAccount = new Map<string, Map<string, QueuedOp>>();
  const of = (acc: string) => byAccount.get(acc) ?? byAccount.set(acc, new Map()).get(acc)!;
  return {
    list: async (acc) => [...of(acc).values()].map((o) => JSON.parse(JSON.stringify(o)) as QueuedOp).sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)),
    put: async (op) => {
      of(op.accountId).set(op.id, JSON.parse(JSON.stringify(op)) as QueuedOp);
    },
    remove: async (acc, id) => {
      of(acc).delete(id);
    },
  };
}
