import { healthService } from '../../health/services/healthService';
import { medicationService } from '../../medication/services';
import { useConnectivityStore } from '../../../services/connectivity';
import { careService } from '../../care/services/careService';
import type { CareCompletePayload, DoseConfirmPayload, HealthRecordPayload } from '../types';
import { createSyncService } from './createSyncService';
import { secureSyncStorage } from './syncStorage';

/** Hàng đợi offline dùng trong app: gửi lại qua đúng các service đang dùng (backend thật hoặc mock). */
export const syncService = createSyncService({
  storage: secureSyncStorage,
  isOffline: () => useConnectivityStore.getState().isOffline(),
  senders: {
    DOSE_CONFIRM: (op) => {
      const p = op.payload as DoseConfirmPayload;
      return medicationService.reportDoseEvent(op.profileId, p.occurrenceId, p.request, op.id);
    },
    CARE_COMPLETE: (op) => {
      const p = op.payload as CareCompletePayload;
      return careService.completeTask(op.profileId, p.taskId, { expected_version: p.expectedVersion }, op.id);
    },
    HEALTH_RECORD: (op) => healthService.createRecord(op.profileId, (op.payload as HealthRecordPayload).request, op.id),
  },
});
