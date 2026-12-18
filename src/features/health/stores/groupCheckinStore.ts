import { create } from 'zustand';
import type { BeQuestion, BeSession } from '../api/groupCheckinApi';

/** Phiên hỏi đáp đang làm trên server, theo tài khoản + hồ sơ; giữ lại các câu đã gặp để quay lại sửa. */
type Entry = { session: BeSession; questions: Record<string, BeQuestion> };
type Store = {
  entries: Record<string, Entry>;
  set: (key: string, session: BeSession) => void;
  clear: (key: string) => void;
};

export const useGroupCheckinStore = create<Store>((set) => ({
  entries: {},
  set: (key, session) =>
    set((s) => ({
      entries: {
        ...s.entries,
        [key]: { session, questions: { ...(s.entries[key]?.questions ?? {}), ...(session.next_question ? { [session.next_question.question_id]: session.next_question } : {}) } },
      },
    })),
  clear: (key) => set((s) => ({ entries: Object.fromEntries(Object.entries(s.entries).filter(([k]) => k !== key)) })),
}));
