import { ReminderError } from '../types';

export const toReminderErrorMessage = (error: unknown): string => {
  if (error instanceof ReminderError) {
    switch (error.code) {
      case 'NO_PERMISSION':
        return 'Chưa có quyền thông báo trên thiết bị. Hãy cho phép thông báo để nhận lời nhắc.';
      case 'SCHEDULE_FAILED':
        return 'Chưa đặt được lời nhắc trên thiết bị. Hãy thử lại sau.';
      case 'LOAD_FAILED':
        return 'Chưa tải được lịch thuốc để đặt lời nhắc. Các lời nhắc hiện có được giữ nguyên.';
      case 'NOT_ENABLED':
        return 'Hãy bật nhắc thuốc trước.';
    }
  }
  return 'Có lỗi xảy ra. Hãy thử lại sau.';
};
