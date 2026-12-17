// Backend Handoff mục 05 · Flow 02–03.
export type RecurrenceType = 'DAILY' | 'ONCE' | 'WEEKLY';

export type RecurrenceDto = {
  type: RecurrenceType;
  local_times: string[]; // "HH:mm" theo múi giờ hồ sơ
  start_date: string; // YYYY-MM-DD
  end_date?: string | null;
  /** WEEKLY: 0 = Chủ nhật ... */
  weekdays?: number[];
};

export type ScheduleDto = {
  schedule_id: string;
  profile_id: string;
  medication_name: string;
  instructions: string | null;
  recurrence: RecurrenceDto;
  timezone: string;
  status: 'ACTIVE' | 'STOPPED';
  version: number;
  effective_at: string | null;
};

export type ScheduleListResponse = { items: ScheduleDto[]; next_cursor: string | null };

export type CreateScheduleRequest = {
  medication_name: string;
  instructions: string;
  recurrence: RecurrenceDto;
  timezone: string;
};
export type UpdateScheduleRequest = Partial<CreateScheduleRequest> & { expected_version: number };
export type StopScheduleRequest = { expected_version: number };

/** Response 201/200 của lệnh ghi lịch (ví dụ trong handoff). */
export type ScheduleWriteResponse = {
  operation_id: string;
  operation_status: string;
  profile_id: string;
  schedule_id: string;
  version: number;
  status: 'ACTIVE' | 'STOPPED';
  effective_at: string | null;
};

/** Sự kiện ghi nhận lần dùng (Flow 03). */
export type DoseEventType = 'CONFIRM_TAKEN' | 'AMEND_TAKEN' | 'RETRACT_CONFIRMATION';

export type DoseEventDto = {
  event_id: string;
  type: DoseEventType | string;
  reported_taken_at: string | null;
  actor_name: string;
  created_at: string;
  version: number;
  /** Lý do hiệu chỉnh (AMEND_TAKEN, RETRACT_CONFIRMATION). */
  reason?: string | null;
};

export type DoseOccurrenceDto = {
  occurrence_id: string;
  profile_id: string;
  schedule_id: string;
  schedule_version: number;
  medication_name: string;
  instructions: string | null;
  scheduled_at: string; // ISO UTC
  timezone: string;
  status: 'NOT_REPORTED' | 'CONFIRMED';
  version: number;
  current_event: DoseEventDto | null;
  events: DoseEventDto[];
  allowed_actions: string[];
};

export type DoseEventRequest = {
  type: DoseEventType;
  expected_version: number;
  /** Bắt buộc với CONFIRM_TAKEN và AMEND_TAKEN; không gửi với RETRACT_CONFIRMATION. */
  reported_taken_at?: string;
  /** Bắt buộc với AMEND_TAKEN và RETRACT_CONFIRMATION. */
  reason?: string;
};
export type DoseEventResponse = {
  operation_id: string;
  operation_status: string;
  profile_id: string;
  occurrence_id: string;
  version: number;
  status: 'NOT_REPORTED' | 'CONFIRMED';
};

export type DoseHistoryItem = Pick<
  DoseOccurrenceDto,
  'occurrence_id' | 'schedule_id' | 'medication_name' | 'scheduled_at' | 'timezone' | 'status' | 'version' | 'events'
>;
export type DoseHistoryResponse = { items: DoseHistoryItem[]; next_cursor: string | null };

// ---- Mô hình cho UI ----
export type MedicationDraft = {
  name: string;
  instruction: string;
  repeat: RecurrenceType;
  weekdays: number[];
  time: string; // HH:mm
  startDate: string;
  endDate: string; // rỗng nếu không có
};
