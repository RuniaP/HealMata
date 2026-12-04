import * as SecureStore from 'expo-secure-store';

/**
 * Kho báo cáo đã lưu, tách theo tài khoản. Mỗi báo cáo là một khối JSON được chia thành nhiều khóa nhỏ
 * (kho bảo mật giới hạn kích thước mỗi giá trị). Báo cáo chứa dữ liệu sức khỏe nên dùng kho bảo mật.
 */
export type ReportBlobStore = {
  list: (accountId: string) => Promise<string[]>;
  put: (accountId: string, id: string, json: string) => Promise<void>;
  get: (accountId: string, id: string) => Promise<string | null>;
  remove: (accountId: string, id: string) => Promise<void>;
};

export const CHUNK_SIZE = 1500;
const safe = (s: string) => s.replace(/[^A-Za-z0-9._-]/g, '_');
const base = (acc: string) => `healmata.reports.${safe(acc)}`;
const idxKey = (acc: string) => `${base(acc)}.idx`;
const nKey = (acc: string, id: string) => `${base(acc)}.${safe(id)}.n`;
const cKey = (acc: string, id: string, i: number) => `${base(acc)}.${safe(id)}.c${i}`;

async function readIdx(acc: string): Promise<string[]> {
  try {
    const raw = await SecureStore.getItemAsync(idxKey(acc));
    const v = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const chunk = (s: string, size = CHUNK_SIZE) => {
  const out: string[] = [];
  for (let i = 0; i < s.length; i += size) out.push(s.slice(i, i + size));
  return out.length ? out : [''];
};

export const secureReportStore: ReportBlobStore = {
  list: readIdx,
  put: async (acc, id, json) => {
    const parts = chunk(json);
    // Ghi các mảnh trước, ghi số mảnh sau cùng: báo cáo chỉ "tồn tại" khi đã ghi đủ.
    for (let i = 0; i < parts.length; i += 1) await SecureStore.setItemAsync(cKey(acc, id, i), parts[i]);
    await SecureStore.setItemAsync(nKey(acc, id), String(parts.length));
    const ids = await readIdx(acc);
    if (!ids.includes(id)) await SecureStore.setItemAsync(idxKey(acc), JSON.stringify([...ids, id]));
  },
  get: async (acc, id) => {
    try {
      const n = Number(await SecureStore.getItemAsync(nKey(acc, id)));
      if (!Number.isInteger(n) || n < 1) return null;
      let s = '';
      for (let i = 0; i < n; i += 1) {
        const part = await SecureStore.getItemAsync(cKey(acc, id, i));
        if (part === null) return null; // thiếu mảnh: coi như hỏng
        s += part;
      }
      return s;
    } catch {
      return null;
    }
  },
  remove: async (acc, id) => {
    const n = Number(await SecureStore.getItemAsync(nKey(acc, id)).catch(() => '0'));
    for (let i = 0; i < (Number.isInteger(n) ? n : 0); i += 1) await SecureStore.deleteItemAsync(cKey(acc, id, i));
    await SecureStore.deleteItemAsync(nKey(acc, id));
    const ids = await readIdx(acc);
    await SecureStore.setItemAsync(idxKey(acc), JSON.stringify(ids.filter((x) => x !== id)));
  },
};

/** Kho trong bộ nhớ, dùng cho kiểm thử. */
export function createMemoryReportStore(): ReportBlobStore {
  const m = new Map<string, Map<string, string>>();
  const of = (acc: string) => m.get(acc) ?? m.set(acc, new Map()).get(acc)!;
  return {
    list: async (acc) => [...of(acc).keys()],
    put: async (acc, id, json) => void of(acc).set(id, json),
    get: async (acc, id) => of(acc).get(id) ?? null,
    remove: async (acc, id) => void of(acc).delete(id),
  };
}
