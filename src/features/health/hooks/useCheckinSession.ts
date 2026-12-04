import { useCallback } from 'react';
import { useActiveProfile, useCurrentUser } from '../../auth';
import { checkinDraftKey, useCheckinDraftStore, type CheckinDraft } from '../stores';

/** Nháp AI hỏi thăm của hồ sơ đang xem, cùng các thao tác gắn sẵn với đúng nháp đó. */
export function useCheckinSession() {
  const user = useCurrentUser();
  const profile = useActiveProfile();
  const key = user && profile ? checkinDraftKey(user.accountId, profile.profileId) : null;
  const draft = useCheckinDraftStore((s) => (key ? s.drafts[key] ?? null : null));

  const start = useCallback(() => (key ? useCheckinDraftStore.getState().start(key) : null), [key]);
  const restart = useCallback(() => (key ? useCheckinDraftStore.getState().restart(key) : null), [key]);
  const patch = useCallback((p: Partial<CheckinDraft>) => key && useCheckinDraftStore.getState().patch(key, p), [key]);

  return { key, draft, start, restart, patch };
}
