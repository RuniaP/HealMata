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

/**
 * Thông báo lỗi cho LỊCH thuốc (tạo, sửa, dừng, xem), theo bảng mã lỗi của backend (API_HANDOFF_FRONTEND, Flow 02):
 * VERSION_CONFLICT và RESOURCE_STATE_CONFLICT có lời riêng; VALIDATION_FAILED hiển thị nội dung chi tiết server trả về.
 */
export function toScheduleErrorMessage(error: unknown, isWrite = false): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'ACCESS_DENIED':
        return 'Bạn không có quyền thao tác trên hồ sơ này.';
      case 'RESOURCE_NOT_FOUND':
        return 'Lịch thuốc hoặc hồ sơ không tồn tại.';
      case 'VERSION_CONFLICT':
        return 'Lịch thuốc đã được cập nhật ở nơi khác. Vui lòng tải lại dữ liệu mới nhất.';
      case 'RESOURCE_STATE_CONFLICT':
        return 'Lịch thuốc này đã dừng, không thể thao tác tiếp.';
      case 'OPERATION_KEY_REUSED':
        return 'Thao tác này đã được gửi trước đó với nội dung khác. Hãy bấm lưu lại để thử lần nữa.';
      case 'VALIDATION_FAILED':
        return error.serverMessage?.trim() || 'Thông tin lịch thuốc chưa hợp lệ. Hãy kiểm tra lại.';
      case 'INTERNAL_ERROR':
        return 'Hệ thống gián đoạn. Vui lòng thử lại sau giây lát.';
    }
  }
  return toMedicationErrorMessage(error, isWrite);
}

/** Lỗi cho biết dữ liệu trên máy đã cũ so với server: cần tải lại bản mới nhất. */
export const isStaleScheduleError = (error: unknown) => error instanceof ApiError && (error.code === 'VERSION_CONFLICT' || error.code === 'RESOURCE_STATE_CONFLICT');
