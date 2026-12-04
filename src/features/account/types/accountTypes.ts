import type { DoseEventDto, DoseHistoryItem, RecurrenceDto, ScheduleDto } from '../../medication/types';
import type { HealthRecordDto } from '../../health/types';

// ---- Xuất dữ liệu (prototype HM-SCR-22) ----
export type ExportType = 'ALL' | 'MEDICATION' | 'HEALTH';
export const EXPORT_TYPE_OPTIONS: { value: ExportType; label: string }[] = [
  { value: 'ALL', label: 'Tất cả dữ liệu của tôi' },
  { value: 'MEDICATION', label: 'Thuốc và ghi nhận' },
  { value: 'HEALTH', label: 'Sức khỏe' },
];
export const exportTypeLabel = (t: ExportType) => EXPORT_TYPE_OPTIONS.find((o) => o.value === t)?.label ?? '';

export type ExportScope = { type: ExportType; from: string; to: string };

export type ExportedMedicine = {
  scheduleId: string;
  medicationName: string;
  instructions: string | null;
  recurrence: RecurrenceDto;
  timezone: string;
  status: ScheduleDto['status'];
  version: number;
};
export type ExportedConfirmation = {
  occurrenceId: string;
  scheduleId: string;
  medicationName: string;
  scheduledAt: string;
  timezone: string;
  status: DoseHistoryItem['status'];
  events: { type: DoseEventDto['type']; reportedTakenAt: string | null; actor: string; recordedAt: string; reason: string | null }[];
};

/** Nội dung tệp xuất (JSON): dữ liệu gốc của chủ hồ sơ tại một mốc thời gian. */
export type ExportSnapshot = {
  format: 'healmata-export';
  version: 1;
  owner: string;
  cutoff: string;
  range: { from: string; to: string };
  scope: ExportType;
  medicines?: ExportedMedicine[];
  confirmations?: ExportedConfirmation[];
  health?: HealthRecordDto[];
  notes: string[];
};

export type ExportJobStatus = 'PROCESSING' | 'READY' | 'FAILED';
export type ExportJob = {
  /** Mã yêu cầu, ví dụ EXP-3F9A1C2B. */
  id: string;
  status: ExportJobStatus;
  scope: ExportScope;
  profileId: string;
  ownerName: string;
  /** Mốc dữ liệu: dữ liệu trong tệp là dữ liệu tại thời điểm này. */
  cutoff: string;
  snapshot: ExportSnapshot | null;
  error?: string;
};

// ---- Xóa tài khoản (prototype HM-SCR-21) ----
export type DeletionStoreKey = 'profile' | 'health' | 'files';
export type DeletionStatus = 'PROCESSING' | 'COMPLETE';
export type DeleteAccountRequest = { confirmation: 'XOA' };
export type DeletionRequestDto = {
  request_id: string;
  status: DeletionStatus;
  /** Từng kho dữ liệu đã được xử lý xong hay chưa. */
  stores: Record<DeletionStoreKey, boolean>;
  received_at: string;
  updated_at: string;
};
/** Con trỏ lưu trên máy để theo dõi yêu cầu sau khi phiên đăng nhập đã bị khóa. */
export type StoredDeletionRequest = { requestId: string; receivedAt: string };
