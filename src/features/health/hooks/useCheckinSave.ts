import { useState } from 'react';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { ApiError } from '../../../services/apiClient';
import { queuedWrite } from '../../sync/services/queuedWrite';
import type { AppStackParamList } from '../../../types';
import { useActiveProfile, useSubjectAccess } from '../../auth';
import { buildCheckinRequest, healthService, saveCheckinEntry } from '../services';
import { useCheckinDraftStore } from '../stores';
import { toHealthErrorMessage } from '../utils';
import { useCheckinSession } from './useCheckinSession';

/** Lưu lượt hỏi đáp. */
export function useCheckinSave() {
  const navigation = useNavigation<NavigationProp<AppStackParamList>>();
  const profile = useActiveProfile();
  const access = useSubjectAccess();
  const session = useCheckinSession();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    // Đọc nháp mới nhất trong store (giờ vừa sửa đã được patch ngay trước khi gọi save).
    const draft = session.key ? useCheckinDraftStore.getState().drafts[session.key] : null;
    if (!draft || !profile || saving) return;
    setSaving(true);
    setError(null);
    try {
      if (access.isShared) {
        const record = await saveCheckinEntry(profile.profileId, profile.timezone, draft);
        session.patch({ status: 'saved', recordId: record.record_id });
        navigation.navigate('MainTabs', { screen: 'Health' });
        return;
      }
      const request = buildCheckinRequest(profile.timezone, draft);
      const r = await queuedWrite(
        { id: draft.entryId, profileId: profile.profileId, kind: 'HEALTH_RECORD', dedupeKey: `checkin:${draft.entryId}`, payload: { request } },
        () => healthService.createRecord(profile.profileId, request, draft.entryId),
      );
      if (r.status === 'QUEUED') {
        session.patch({ status: 'queued' });
        navigation.navigate('Sync'); // đã lưu trên máy, xem thao tác chờ gửi
      } else {
        session.patch({ status: 'saved', recordId: r.result.record_id });
        navigation.navigate('MainTabs', { screen: 'Health' }); // về Lịch sử sức khỏe
      }
    } catch (e) {
      if (e instanceof ApiError && e.isClientError) session.patch({ status: 'pending' });
      setError(toHealthErrorMessage(e, true));
    } finally {
      setSaving(false);
    }
  };

  return { save, saving, error };
}
