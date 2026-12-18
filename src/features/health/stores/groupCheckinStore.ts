import { create } from 'zustand';
import type { Language } from '../../../i18n/translate';
import type { BeQuestion, BeSession } from '../api/groupCheckinApi';

/** Phiên hỏi đáp đang làm trên server, theo tài khoản + hồ sơ; giữ lại các câu đã gặp để quay lại sửa. */
type Entry = { session: BeSession; locale: Language; questions: Record<string, BeQuestion>; questionLocales: Record<string, Language> };
type Store = {
  entries: Record<string, Entry>;
  set: (key: string, session: BeSession, locale: Language) => void;
  clear: (key: string) => void;
};

export const useGroupCheckinStore = create<Store>((set) => ({
  entries: {},
  set: (key, session, locale) =>
    set((s) => ({
      entries: {
        ...s.entries,
        [key]: {
          session, locale,
          questions: {
            ...(s.entries[key]?.session.session_id === session.session_id ? s.entries[key].questions : {}),
            ...(session.next_question ? { [session.next_question.question_id]: session.next_question } : {}),
          },
          questionLocales: {
            ...(s.entries[key]?.session.session_id === session.session_id ? s.entries[key].questionLocales : {}),
            ...(session.next_question ? { [session.next_question.question_id]: locale } : {}),
          },
        },
      },
    })),
  clear: (key) => set((s) => ({ entries: Object.fromEntries(Object.entries(s.entries).filter(([k]) => k !== key)) })),
}));
