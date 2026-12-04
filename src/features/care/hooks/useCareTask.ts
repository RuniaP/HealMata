import { useCallback, useRef, useState } from 'react';
import { createIdempotencyKey } from '../../../services/apiClient';
import { useFocusResource } from '../../../hooks/useFocusResource';
import { useActiveProfile } from '../../auth';
import { careService } from '../services/careService';
import type { CareTaskDto } from '../types';
import { toCareErrorMessage } from '../utils/careErrors';

/**
 * Một việc chăm sóc của hồ sơ đang xem: tải lại khi vào màn, và chạy một lệnh ghi (nhận, từ chối, hoàn tất, bàn giao...).
 * Mỗi lệnh dùng một Idempotency-Key theo (lệnh, phiên bản): bấm lại hoặc gửi lại sau lỗi mạng không tạo thêm một lần ghi.
 */
export function useCareTask(taskId: string) {
  const profile = useActiveProfile();
  const profileId = profile?.profileId ?? null;
  const loader = useCallback(() => careService.getTask(profileId as string, taskId), [profileId, taskId]);
  const resource = useFocusResource(loader, { enabled: !!profileId, mapError: (e) => toCareErrorMessage(e) });
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const keys = useRef(new Map<string, string>());

  const run = useCallback(
    async (name: string, call: (task: CareTaskDto, key: string) => Promise<unknown>): Promise<boolean> => {
      const task = resource.data;
      if (!task || !profileId || busy) return false;
      const id = `${name}:${task.version}`;
      if (!keys.current.has(id)) keys.current.set(id, createIdempotencyKey());
      setBusy(true);
      setActionError(null);
      try {
        await call(task, keys.current.get(id) as string);
        keys.current.delete(id);
        await resource.reload();
        return true;
      } catch (e) {
        setActionError(toCareErrorMessage(e, true));
        // Việc đã đổi ở nơi khác: tải lại để lần sau dùng đúng phiên bản.
        void resource.reload();
        return false;
      } finally {
        setBusy(false);
      }
    },
    [resource, profileId, busy],
  );

  return { ...resource, task: resource.data, profile, profileId, busy, actionError, setActionError, run };
}
