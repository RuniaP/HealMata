import { ApiError } from '../../../services/apiClient';
import { toMedicationErrorMessage } from '../../medication/utils/medicationErrors';

export const toBookingErrorMessage = (error: unknown, isWrite = false): string => {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'SLOT_UNAVAILABLE':
        return 'Khung giờ này vừa có người giữ chỗ hoặc đã có lịch. Hãy chọn khung giờ khác.';
      case 'SLOT_IN_PAST':
        return 'Khung giờ này đã qua. Hãy chọn thời điểm sau.';
      case 'VALIDATION_FAILED':
        return 'Thông tin đặt lịch chưa hợp lệ. Hãy kiểm tra người được tư vấn, ngày giờ và lý do.';
      case 'RESOURCE_NOT_FOUND':
        return 'Không tìm thấy thông tin này. Có thể giữ chỗ đã hết hạn.';
      case 'RESOURCE_STATE_CONFLICT':
        return 'Thao tác không còn phù hợp với trạng thái hiện tại của lịch.';
      case 'ACCESS_DENIED':
        return 'Bạn không có quyền đặt lịch cho hồ sơ này.';
      case 'CHANGE_WINDOW_CLOSED':
        return 'Đã quá thời hạn đổi hoặc hủy lịch này. Lịch hiện tại được giữ nguyên.';
      case 'VERSION_CONFLICT':
        return 'Lịch này vừa được cập nhật ở nơi khác. Hãy quay lại chi tiết lịch để xem bản mới nhất.';
    }
  }
  return toMedicationErrorMessage(error, isWrite);
};
