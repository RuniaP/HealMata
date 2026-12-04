import { shouldMock } from '../../auth/utils/demoConfig';
import { medicationApi, medicationApiMock, scheduleApi, type MedicationApi } from '../api';

// Lịch thuốc (Flow 02) dùng backend thật khi tắt mock; lần dùng, "Đã uống" và lịch sử backend chưa có nên vẫn chạy mock.
export const medicationService: MedicationApi = shouldMock('schedules')
  ? medicationApiMock
  : {
      ...(shouldMock('doses') ? medicationApiMock : medicationApi),
      ...scheduleApi,
    };
