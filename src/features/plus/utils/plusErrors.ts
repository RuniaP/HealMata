import { ApiError } from '../../../services/apiClient';
import { toMedicationErrorMessage } from '../../medication/utils/medicationErrors';

export const toPlusErrorMessage = (error: unknown, isWrite = false): string => {
  if (error instanceof ApiError) {
    if (error.code === 'RESOURCE_STATE_CONFLICT') return 'Bạn đã có gói Family Plus hoặc gói đang chờ xác minh, nên thao tác này chưa phù hợp.';
    if (error.code === 'VALIDATION_FAILED') return 'Mã giao dịch không hợp lệ. Hãy kiểm tra lại.';
  }
  return toMedicationErrorMessage(error, isWrite);
};
