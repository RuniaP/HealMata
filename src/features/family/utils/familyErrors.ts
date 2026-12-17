import { ApiError } from '../../../services/apiClient';
import { toMedicationErrorMessage } from '../../medication/utils/medicationErrors';

/** Thông báo lỗi cho Gia đình. */
export const toFamilyErrorMessage = (error: unknown, isWrite = false): string => {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'INVITATION_ALREADY_EXISTS':
        return 'Bạn đã có lời mời đang chờ cho email này. Hãy hủy lời mời cũ nếu muốn tạo lại.';
      case 'SELF_INVITATION':
        return 'Bạn không thể mời chính mình.';
      case 'ACCESS_DENIED':
        // Prototype: "Thao tác thuộc tài khoản khác" (lời mời hoặc quyền của người khác, hoặc bạn không còn quyền).
        return 'Thao tác thuộc tài khoản khác hoặc bạn không còn quyền. Hãy đăng nhập đúng tài khoản để tiếp tục.';
    }
  }
  return toMedicationErrorMessage(error, isWrite);
};
