import { healthService } from '../../health/services/healthService';
import { medicationService } from '../../medication/services';
import { createReportService } from './createReportService';
import { secureReportStore } from './reportStorage';

/** Dịch vụ báo cáo dùng trong app: dữ liệu từ healthService và medicationService (backend thật hoặc mock). */
export const reportService = createReportService({
  blobs: secureReportStore,
  listRecords: async (profileId, from, to) => (await healthService.listRecords(profileId, from, to)).items,
  medicineSummary: async (profileId, from, to) => {
    const [schedules, history] = await Promise.all([medicationService.listSchedules(profileId), medicationService.getDoseHistory(profileId, from, to)]);
    return { schedules: schedules.items.length, events: history.items.reduce((n, h) => n + h.events.length, 0) };
  },
});
