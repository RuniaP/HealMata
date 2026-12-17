import { reminderService } from '../../reminders/services/reminderService';
import { useAuthStore } from '../../auth/stores/authStore';
import { reportService } from '../../reports/services/reportService';
import { syncService } from '../../sync/services/syncService';
import { useSyncStore } from '../../sync/stores/syncStore';
import { useDeletionRequestStore } from '../stores/deletionRequestStore';
import { useExportStore } from '../stores/exportStore';
import type { DeletionRequestDto } from '../types';
import { accountService } from './accountService';
import { GROUP_BACKEND } from '../../auth/utils/demoConfig';
import { ApiError } from '../../../services/apiClient';

/** Gửi yêu cầu xóa tài khoản (prototype HM-SCR-21). */
export async function requestAccountDeletion(key: string): Promise<DeletionRequestDto> {
  if (GROUP_BACKEND) throw new ApiError('FEATURE_NOT_AVAILABLE', 501);
  const user = useAuthStore.getState().currentUser;
  const dto = await accountService.requestDeletion({ confirmation: 'XOA' }, key);
  await useDeletionRequestStore.getState().remember(dto);
  if (user) {
    await reminderService.disable(user.accountId).catch(() => undefined);
    await syncService.removeAll(user.accountId).catch(() => undefined);
    await reportService.removeAll(user.accountId).catch(() => undefined); // báo cáo đã lưu trên máy
  }
  useSyncStore.getState().reset();
  useExportStore.getState().clear();
  await useAuthStore.getState().logout();
  return dto;
}
