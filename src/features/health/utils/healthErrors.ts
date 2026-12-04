import { ApiError } from '../../../services/apiClient';
import { toMedicationErrorMessage } from '../../medication/utils/medicationErrors';

/** Thông báo lỗi cho Sức khỏe (dùng chung quy tắc lỗi ghi với Thuốc: chưa rõ kết quả, xung đột phiên bản...). */
export const toHealthErrorMessage = (error: unknown, isWrite = false): string =>
  error instanceof ApiError ? toMedicationErrorMessage(error, isWrite) : toMedicationErrorMessage(error, isWrite);
