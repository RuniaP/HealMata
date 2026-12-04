import { create } from 'zustand';
import { ApiError } from '../../../services/apiClient';
import { accountService } from '../services/accountService';
import { secureDeletionRequestStorage } from '../services/deletionRequestStorage';
import type { DeletionRequestDto, StoredDeletionRequest } from '../types';

type DeletionRequestState = {
  request: StoredDeletionRequest | null;
  /** Tiến độ theo lần kiểm tra gần nhất. */
  status: DeletionRequestDto | null;
  /** Vừa gửi yêu cầu xong: màn hình đầu tiên sau khi đăng xuất là màn theo dõi. */
  justRequested: boolean;
  loaded: boolean;
  error: string | null;
  checking: boolean;
  load: () => Promise<void>;
  /** Ghi nhận yêu cầu mới (đã được server tiếp nhận). */
  remember: (dto: DeletionRequestDto) => Promise<void>;
  poll: () => Promise<void>;
  /** Ẩn thông báo theo dõi (sau khi hoàn tất, hoặc người dùng không cần theo dõi nữa). */
  dismiss: () => Promise<void>;
};

export const useDeletionRequestStore = create<DeletionRequestState>((set, get) => ({
  request: null,
  status: null,
  justRequested: false,
  loaded: false,
  error: null,
  checking: false,
  load: async () => {
    const request = await secureDeletionRequestStorage.load();
    set({ request: get().request ?? request, loaded: true });
  },
  remember: async (dto) => {
    const request = { requestId: dto.request_id, receivedAt: dto.received_at };
    await secureDeletionRequestStorage.save(request);
    set({ request, status: dto, justRequested: true, loaded: true, error: null });
  },
  poll: async () => {
    const request = get().request;
    if (!request || get().checking) return;
    set({ checking: true, error: null });
    try {
      set({ status: await accountService.getDeletion(request.requestId) });
    } catch (e) {
      set({ error: e instanceof ApiError && e.httpStatus === 404 ? 'Không tìm thấy yêu cầu xóa này.' : 'Chưa kiểm tra được tiến độ. Hãy thử lại sau.' });
    } finally {
      set({ checking: false });
    }
  },
  dismiss: async () => {
    await secureDeletionRequestStorage.clear();
    set({ request: null, status: null, justRequested: false, error: null });
  },
}));
