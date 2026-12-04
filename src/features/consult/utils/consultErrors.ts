import { ApiError } from '../../../services/apiClient';
import { toBookingErrorMessage } from '../../booking/utils/bookingErrors';

/** Thông báo lỗi cho chuẩn bị, tham gia và tài liệu. Lỗi chung (mạng, hết phiên...) dùng lại thông báo của booking. */
export const toConsultErrorMessage = (error: unknown, isWrite = false): string => {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'VALIDATION_FAILED':
        return 'Hãy chọn ít nhất một nhóm dữ liệu để chia sẻ.';
      case 'VERSION_CONFLICT':
        return 'Phạm vi chia sẻ vừa được cập nhật ở nơi khác. Hãy xem lại bản mới nhất rồi chia sẻ lại.';
      case 'RESOURCE_STATE_CONFLICT':
        return 'Lịch hoặc buổi tư vấn không còn ở trạng thái cho thao tác này. Hãy tải lại.';
      case 'ACCESS_DENIED':
        return 'Chỉ chủ hồ sơ mới chia sẻ dữ liệu cho buổi tư vấn.';
      default:
        break;
    }
  }
  return toBookingErrorMessage(error, isWrite);
};
