import { GROUP_BACKEND } from '../../auth/utils/demoConfig';
import { healthService } from '../../health/services/healthService';
import { medicationService } from '../../medication/services';
import { createReportService } from './createReportService';
import { getServerAnalysis } from './groupAnalysisApi';
import { createGroupReportService } from './groupReportService';
import { secureReportStore } from './reportStorage';

/** Dịch vụ báo cáo dùng trong app: dữ liệu từ healthService và medicationService (backend thật hoặc mock). */
const local = createReportService({
  blobs: secureReportStore,
  remoteAnalysis: GROUP_BACKEND ? getServerAnalysis : undefined,
  listRecords: async (profileId, from, to) => (await healthService.listRecords(profileId, from, to)).items,
  medicineSummary: async (profileId, from, to) => {
    const [schedules, history] = await Promise.all([medicationService.listSchedules(profileId), medicationService.getDoseHistory(profileId, from, to)]);
    return { schedules: schedules.items.length, events: history.items.reduce((n, h) => n + h.events.length, 0) };
  },
});

/** Back-end nhóm: tạo, đọc báo cáo trên server; phân tích xem trước vẫn dùng chung bộ tính của app. */
export const reportService: ReturnType<typeof createReportService> = GROUP_BACKEND
  ? { ...local, ...createGroupReportService({ blobs: secureReportStore }) }
  : local;
