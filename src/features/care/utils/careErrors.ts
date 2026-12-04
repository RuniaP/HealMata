import { ApiError } from '../../../services/apiClient';
import { toMedicationErrorMessage } from '../../medication/utils/medicationErrors';

/** Thông báo lỗi cho việc chăm sóc. Lỗi mạng, timeout và lỗi máy chủ dùng chung quy tắc lỗi ghi. */
export const toCareErrorMessage = (error: unknown, isWrite = false): string => {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'ACCESS_DENIED':
        return 'Bạn không còn quyền thực hiện thao tác này với việc chăm sóc.';
      case 'VERSION_CONFLICT':
        return 'Việc đã được cập nhật ở nơi khác. Hãy tải lại để xem bản mới nhất.';
      case 'RESOURCE_STATE_CONFLICT':
        return 'Thao tác không còn phù hợp với trạng thái hiện tại của việc.';
      case 'VALIDATION_FAILED':
        return 'Thông tin chưa hợp lệ. Hãy kiểm tra tên việc, nội dung và người nhận.';
      case 'RESOURCE_NOT_FOUND':
        return 'Không tìm thấy việc chăm sóc này.';
    }
  }
  return toMedicationErrorMessage(error, isWrite);
};
