import { create } from 'zustand';
import { useAuthStore } from '../../auth/stores/authStore';
import { reportService } from '../services/reportService';
import type { CreateReportInput, ReportDto } from '../types';

type ReportState = {
  /** Báo cáo đã lưu của tài khoản đang đăng nhập (mọi hồ sơ). */
  reports: ReportDto[];
  loaded: boolean;
  busy: boolean;
  error: string | null;
  load: () => Promise<void>;
  /** "Tạo báo cáo": ghi yêu cầu (đang xử lý) rồi phân tích; màn danh sách tự cập nhật khi xong. */
  create: (input: CreateReportInput) => Promise<ReportDto | null>;
  remove: (id: string) => Promise<void>;
  reset: () => void;
};

const accountId = () => useAuthStore.getState().currentUser?.accountId ?? null;

export const useReportStore = create<ReportState>((set, get) => ({
  reports: [],
  loaded: false,
  busy: false,
  error: null,
  load: async () => {
    const id = accountId();
    if (!id) return;
    try {
      set({ reports: await reportService.list(id), loaded: true, error: null });
    } catch {
      set({ error: 'Chưa tải được danh sách báo cáo.', loaded: true });
    }
  },
  create: async (input) => {
    const id = accountId();
    if (!id) return null;
    set({ busy: true, error: null });
    try {
      const report = await reportService.create(id, input);
      await get().load();
      // Làm mới khi phân tích xong (thường rất nhanh).
      void reportService.settled().then(() => get().load());
      return report;
    } catch {
      set({ error: 'Chưa tạo được báo cáo. Hãy thử lại.' });
      return null;
    } finally {
      set({ busy: false });
    }
  },
  remove: async (reportId) => {
    const id = accountId();
    if (!id) return;
    await reportService.remove(id, reportId);
    await get().load();
  },
  reset: () => set({ reports: [], loaded: false, busy: false, error: null }),
}));

// Đổi hoặc thoát tài khoản: không để báo cáo của tài khoản trước hiện ở tài khoản sau (dữ liệu vẫn nằm trong kho của tài khoản cũ).
useAuthStore.subscribe((s, prev) => {
  if (prev.currentUser?.accountId !== s.currentUser?.accountId) useReportStore.getState().reset();
});
