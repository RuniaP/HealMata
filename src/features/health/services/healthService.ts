import { shouldMock } from '../../auth/utils/demoConfig';
import { healthApi, healthApiMock } from '../api';

/** Chọn API thật hoặc giả lập: backend chưa có Flow 04 nên đang dùng mock. */
export const healthService = shouldMock('health') ? healthApiMock : healthApi;
