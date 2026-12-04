import { create } from 'zustand';
import { createIdempotencyKey } from '../../../services/apiClient';
import { todayDateString } from '../../../utils/dateTime';
import { healthService } from '../../health/services/healthService';
import { medicationService } from '../../medication/services';
import { useAuthStore } from '../../auth/stores/authStore';
import { accessFor } from '../../auth/utils/subjectAccess';
import { useSyncStore } from '../../sync/stores/syncStore';
import { shareJsonFile, type ShareFile } from '../services/exportShare';
import type { ExportJob, ExportScope, ExportSnapshot } from '../types';
import { buildExportSnapshot, type ExportDeps } from '../utils/exportBuilder';

export type ExportContext = { profileId: string; ownerName: string; pendingOps: number };

export type ExportStoreDeps = {
  build: (input: ExportContext & { scope: ExportScope; now: Date }) => Promise<ExportSnapshot>;
  /** Chỉ chủ hồ sơ (hồ sơ của chính mình) xuất được; hồ sơ được chia sẻ hoặc chưa đăng nhập thì null. */
  getContext: () => ExportContext | null;
  share: ShareFile;
  now?: () => Date;
  newId?: () => string;
};

type ExportState = {
  /** Chỉ giữ trong bộ nhớ (không ghi ra ổ đĩa): tệp xuất chứa dữ liệu sức khỏe. */
  job: ExportJob | null;
  start: (scope: ExportScope) => Promise<ExportJob | null>;
  retry: () => Promise<void>;
  download: () => Promise<'ok' | 'denied' | 'error'>;
  clear: () => void;
  /** Chờ lần dựng tệp đang chạy (dùng cho kiểm thử). */
  settled: () => Promise<void>;
};

export function createExportStore(deps: ExportStoreDeps) {
  const now = () => (deps.now ? deps.now() : new Date());
  let running: Promise<void> = Promise.resolve();
  let generation = 0; // bỏ kết quả của lần dựng cũ nếu đã tạo yêu cầu khác hoặc đã xóa

  return create<ExportState>((set, get) => {
    const run = (job: ExportJob, ctx: ExportContext) => {
      const mine = generation;
      running = deps
        .build({ ...ctx, scope: job.scope, now: new Date(job.cutoff) })
        .then((snapshot) => {
          if (mine === generation) set({ job: { ...job, status: 'READY', snapshot } });
        })
        .catch(() => {
          if (mine === generation) set({ job: { ...job, status: 'FAILED', snapshot: null, error: 'Chưa tạo được tệp dữ liệu. Hãy thử lại.' } });
        });
    };
    return {
      job: null,
      start: async (scope) => {
        const ctx = deps.getContext();
        if (!ctx) return null;
        generation += 1;
        const job: ExportJob = {
          id: deps.newId ? deps.newId() : `EXP-${createIdempotencyKey().replace(/-/g, '').slice(0, 8).toUpperCase()}`,
          status: 'PROCESSING',
          scope,
          profileId: ctx.profileId,
          ownerName: ctx.ownerName,
          cutoff: now().toISOString(),
          snapshot: null,
        };
        set({ job });
        run(job, ctx);
        return job;
      },
      retry: async () => {
        const job = get().job;
        const ctx = deps.getContext();
        if (!job || !ctx) return;
        generation += 1;
        const again: ExportJob = { ...job, status: 'PROCESSING', cutoff: now().toISOString(), snapshot: null, error: undefined };
        set({ job: again });
        run(again, ctx);
      },
      download: async () => {
        const job = get().job;
        // Tải xuống chỉ cho chủ hồ sơ còn đăng nhập (prototype: accessDenied khi không phải chủ hoặc đã xóa).
        if (!job || !deps.getContext()) return 'denied';
        if (job.status !== 'READY' || !job.snapshot) return 'error';
        try {
          await deps.share(`HealMata-du-lieu-${job.cutoff.slice(0, 10)}.json`, JSON.stringify(job.snapshot, null, 2));
          return 'ok';
        } catch {
          return 'error';
        }
      },
      clear: () => {
        generation += 1;
        set({ job: null });
      },
      settled: () => running,
    };
  });
}

const exportDeps: ExportDeps = {
  listSchedules: async (profileId) => (await medicationService.listSchedules(profileId)).items,
  getDoseHistory: async (profileId, from, to) => (await medicationService.getDoseHistory(profileId, from, to)).items,
  listRecords: async (profileId, from, to) => (await healthService.listRecords(profileId, from, to)).items,
};

export const useExportStore = createExportStore({
  build: (input) => buildExportSnapshot(exportDeps, input),
  getContext: () => {
    const user = useAuthStore.getState().currentUser;
    const profile = user?.profiles.find((p) => p.profileId === user.activeProfileId) ?? null;
    if (!user || !profile || !accessFor(profile).active) return null;
    return { profileId: profile.profileId, ownerName: profile.displayName, pendingOps: useSyncStore.getState().ops.length };
  },
  share: shareJsonFile,
});

// Đổi hoặc thoát tài khoản: bỏ tệp xuất trong bộ nhớ.
useAuthStore.subscribe((s, prev) => {
  if (prev.currentUser?.accountId !== s.currentUser?.accountId) useExportStore.getState().clear();
});

export const defaultExportRange = (now = new Date()) => {
  const to = todayDateString(now);
  const from = new Date(now.getTime() + 7 * 3600 * 1000 - 29 * 86400000).toISOString().slice(0, 10);
  return { from, to };
};
