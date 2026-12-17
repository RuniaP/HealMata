import * as SecureStore from 'expo-secure-store';
import { createIdempotencyKey } from '../../../services/apiClient';

const KEY = 'healmata.device.id';
let cached: string | null = null;

/** Mã thiết bị ngẫu nhiên, tạo một lần cho mỗi lần cài app. */
export const deviceIdService = {
  async get(): Promise<string> {
    if (cached) return cached;
    try {
      const stored = await SecureStore.getItemAsync(KEY);
      if (stored) return (cached = stored);
    } catch {
      // không đọc được: dùng mã tạm của lần chạy này
    }
    const id = createIdempotencyKey();
    cached = id;
    try {
      await SecureStore.setItemAsync(KEY, id);
    } catch {
      // không lưu được: mã chỉ có hiệu lực trong lần chạy này
    }
    return id;
  },
  /** Chỉ dùng cho kiểm thử. */
  resetCache() {
    cached = null;
  },
};
