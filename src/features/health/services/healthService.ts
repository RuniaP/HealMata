import { GROUP_BACKEND, shouldMock } from '../../auth/utils/demoConfig';
import { healthApi, healthApiMock } from '../api';
import { groupHealthApi } from '../api/groupHealthApi';
import type { HealthApi } from '../api/healthApi';

// Back-end nhóm: số đo và lượt hỏi đáp AI lấy từ server; bản ghi cũ lưu trong app (hr_...) vẫn đọc được.
const groupService: HealthApi = {
  ...groupHealthApi,
  getRecord: async (p, id) => (id.startsWith('hr_') ? healthApiMock.getRecord(p, id) : groupHealthApi.getRecord(p, id)),
  createRecord: async (p, body, key) => (body.kind === 'CHECKIN' ? healthApiMock.createRecord(p, body, key) : groupHealthApi.createRecord(p, body, key)),
};

export const healthService: HealthApi = shouldMock('health') ? (GROUP_BACKEND ? groupService : healthApiMock) : healthApi;
