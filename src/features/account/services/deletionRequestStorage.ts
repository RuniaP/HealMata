import * as SecureStore from 'expo-secure-store';
import type { StoredDeletionRequest } from '../types';

const KEY = 'healmata.deletion.request';

/** Mã yêu cầu xóa lưu trên máy: kênh theo dõi tối thiểu sau khi phiên đăng nhập đã bị khóa. Không chứa dữ liệu sức khỏe. */
export type DeletionRequestStorage = {
  load: () => Promise<StoredDeletionRequest | null>;
  save: (r: StoredDeletionRequest) => Promise<void>;
  clear: () => Promise<void>;
};

export const secureDeletionRequestStorage: DeletionRequestStorage = {
  load: async () => {
    try {
      const raw = await SecureStore.getItemAsync(KEY);
      const v = raw ? (JSON.parse(raw) as Partial<StoredDeletionRequest>) : null;
      return v && typeof v.requestId === 'string' && typeof v.receivedAt === 'string' ? { requestId: v.requestId, receivedAt: v.receivedAt } : null;
    } catch {
      return null;
    }
  },
  save: async (r) => {
    await SecureStore.setItemAsync(KEY, JSON.stringify(r));
  },
  clear: async () => {
    await SecureStore.deleteItemAsync(KEY);
  },
};
