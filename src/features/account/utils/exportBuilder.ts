import type { DoseHistoryItem, ScheduleDto } from '../../medication/types';
import type { HealthRecordDto } from '../../health/types';
import type { ExportScope, ExportSnapshot } from '../types';

export type ExportDeps = {
  listSchedules: (profileId: string) => Promise<ScheduleDto[]>;
  getDoseHistory: (profileId: string, from: string, to: string) => Promise<DoseHistoryItem[]>;
  listRecords: (profileId: string, from: string, to: string) => Promise<HealthRecordDto[]>;
};

/** Lịch thuốc có hiệu lực trong khoảng ngày (giao nhau với [from, to]). */
const overlaps = (s: ScheduleDto, from: string, to: string) => s.recurrence.start_date <= to && (!s.recurrence.end_date || s.recurrence.end_date >= from);

/**
 * Dựng nội dung tệp xuất tại một mốc thời gian: thuốc (lịch), ghi nhận thuốc (kèm dấu vết hiệu chỉnh), sức khỏe, theo loại và khoảng ngày.
 * Phần chỉ lưu trên máy, chưa đồng bộ, không có trong tệp: số thao tác đó được ghi chú trong `notes`.
 */
export async function buildExportSnapshot(
  deps: ExportDeps,
  input: { profileId: string; ownerName: string; scope: ExportScope; now: Date; pendingOps: number },
): Promise<ExportSnapshot> {
  const { profileId, scope } = input;
  const withMedication = scope.type !== 'HEALTH';
  const withHealth = scope.type !== 'MEDICATION';
  const snapshot: ExportSnapshot = {
    format: 'healmata-export',
    version: 1,
    owner: input.ownerName,
    cutoff: input.now.toISOString(),
    range: { from: scope.from, to: scope.to },
    scope: scope.type,
    notes: [
      'Đây là dữ liệu gốc của chủ hồ sơ tại mốc "cutoff". Bản tải ra ngoài ứng dụng do bạn tự quản lý.',
      input.pendingOps > 0
        ? `Có ${input.pendingOps} thao tác chỉ lưu trên máy và chưa đồng bộ; chưa có trong tệp này.`
        : 'Không có thao tác nào đang chờ đồng bộ tại thời điểm xuất.',
    ],
  };
  if (withMedication) {
    const [schedules, history] = await Promise.all([deps.listSchedules(profileId), deps.getDoseHistory(profileId, scope.from, scope.to)]);
    snapshot.medicines = schedules
      .filter((s) => overlaps(s, scope.from, scope.to))
      .map((s) => ({ scheduleId: s.schedule_id, medicationName: s.medication_name, instructions: s.instructions, recurrence: s.recurrence, timezone: s.timezone, status: s.status, version: s.version }));
    snapshot.confirmations = history
      .filter((h) => h.events.length > 0)
      .map((h) => ({
        occurrenceId: h.occurrence_id,
        scheduleId: h.schedule_id,
        medicationName: h.medication_name,
        scheduledAt: h.scheduled_at,
        timezone: h.timezone,
        status: h.status,
        events: h.events.map((e) => ({ type: e.type, reportedTakenAt: e.reported_taken_at, actor: e.actor_name, recordedAt: e.created_at, reason: e.reason ?? null })),
      }));
  }
  if (withHealth) snapshot.health = await deps.listRecords(profileId, scope.from, scope.to);
  return snapshot;
}
