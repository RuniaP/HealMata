import { create } from 'zustand';
import { createIdempotencyKey } from '../../../services/apiClient';
import type { CheckinAnswers } from '../types';

/**
 * Nháp lượt AI hỏi thăm, tách riêng theo tài khoản + hồ sơ (prototype: aiCheckinDrafts).
 * Thoát giữa chừng rồi bấm "Bắt đầu hỏi đáp" thì tiếp tục đúng câu đang dở. Lưu xong thì lần bấm sau là lượt mới.
 * Hiện nháp nằm trong bộ nhớ (mất khi tắt app).
 */
/** queued: đã lưu trên máy, chờ đồng bộ (offline hoặc lỗi mạng khi gửi). */
export type CheckinStatus = 'editing' | 'pending' | 'queued' | 'saved';

export type CheckinDraft = {
  /** Một lượt = một bản ghi (client_entry_id và Idempotency-Key). */
  entryId: string;
  index: number;
  answers: CheckinAnswers;
  time: string; // HH:mm
  status: CheckinStatus;
  recordId: string | null;
};

export const checkinDraftKey = (accountId: string, profileId: string) => `${accountId}|${profileId}`;

const pad = (n: number) => String(n).padStart(2, '0');
const nowTime = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
// Mã lượt hỏi đáp cũng là Idempotency-Key: theo backend là UUID v4 (tối đa 64 ký tự).
const newEntryId = () => createIdempotencyKey();

const makeDraft = (): CheckinDraft => ({ entryId: newEntryId(), index: 0, answers: {}, time: nowTime(), status: 'editing', recordId: null });

type Store = {
  drafts: Record<string, CheckinDraft>;
  /** Tiếp tục nháp đang dở; nếu chưa có hoặc đã lưu thì tạo lượt mới. */
  start: (key: string) => CheckinDraft;
  /** Luôn tạo lượt mới. */
  restart: (key: string) => CheckinDraft;
  patch: (key: string, patch: Partial<CheckinDraft>) => void;
  reset: () => void;
};

export const useCheckinDraftStore = create<Store>((set, get) => ({
  drafts: {},
  start: (key) => {
    const existing = get().drafts[key];
    if (existing && existing.status !== 'saved' && existing.status !== 'queued') return existing;
    return get().restart(key);
  },
  restart: (key) => {
    const draft = makeDraft();
    set((s) => ({ drafts: { ...s.drafts, [key]: draft } }));
    return draft;
  },
  patch: (key, patch) =>
    set((s) => (s.drafts[key] ? { drafts: { ...s.drafts, [key]: { ...s.drafts[key], ...patch } } } : s)),
  reset: () => set({ drafts: {} }),
}));
