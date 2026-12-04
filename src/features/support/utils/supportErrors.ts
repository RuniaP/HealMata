import { ApiError } from '../../../services/apiClient';
import { toBookingErrorMessage } from '../../booking/utils/bookingErrors';

/** Thông báo lỗi cho phản ánh, bổ sung và kháng nghị. Lỗi chung (mạng, hết phiên...) dùng lại thông báo của booking. */
export const toSupportErrorMessage = (error: unknown, isWrite = false): string => {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'VALIDATION_FAILED':
        return 'Nội dung chưa hợp lệ. Hãy kiểm tra mô tả và các trường đã nhập.';
      case 'RESOURCE_NOT_FOUND':
        return 'Không tìm thấy phản ánh này.';
      case 'RESOURCE_STATE_CONFLICT':
        return 'Chỉ kháng nghị sau khi có quyết định, và mỗi quyết định kháng nghị một lần. Hãy tải lại ca.';
      case 'VERSION_CONFLICT':
        return 'Quyết định vừa được cập nhật. Hãy mở lại ca để đọc kết quả mới nhất rồi kháng nghị nếu cần.';
      default:
        break;
    }
  }
  return toBookingErrorMessage(error, isWrite);
};
