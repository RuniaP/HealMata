import { ApiError } from '../../../services/apiClient';
import { toAuthErrorMessage } from '../../auth/utils/authErrorMapper';

/**
 * Thông báo lỗi cho Thuốc. Với lệnh ghi, lỗi mạng/timeout nghĩa là CHƯA RÕ server đã nhận hay chưa:
 * nhắc người dùng bấm lại (gửi lại cùng Idempotency-Key nên không bị ghi trùng).
 */
export function toMedicationErrorMessage(error: unknown, isWrite = false): string {
  if (error instanceof ApiError) {
    if (isWrite && error.isClientError) return 'Chưa rõ thao tác đã được ghi nhận chưa. Bấm lại để gửi lại an toàn.';
    switch (error.code) {
      case 'VERSION_CONFLICT':
        return 'Thông tin đã được cập nhật ở nơi khác. Hãy quay lại để tải bản mới nhất.';
      case 'RESOURCE_STATE_CONFLICT':
        return 'Thao tác không còn phù hợp với trạng thái hiện tại.';
      case 'RESOURCE_NOT_FOUND':
        return 'Không tìm thấy dữ liệu này.';
      case 'ACCESS_DENIED':
        return 'Bạn không có quyền thực hiện thao tác này cho hồ sơ này.';
      case 'OPERATION_KEY_REUSED':
        return 'Thao tác này đã được gửi với nội dung khác. Hãy thực hiện lại từ đầu.';
    }
  }
  return toAuthErrorMessage(error);
}
