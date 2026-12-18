// Flow 04 (Sức khỏe) thuộc đợt sau của Backend Handoff, CHƯA có hợp đồng API.
export type HealthMetric = 'BLOOD_PRESSURE' | 'HEART_RATE' | 'WEIGHT' | 'TEMPERATURE';
export type HealthSource = 'SELF_ENTRY' | 'EXTERNAL_DEVICE' | 'CAREGIVER_ENTRY' | 'SELF_REPORT';
export type HealthKind = 'MEASUREMENT' | 'CHECKIN';

/** Đáp án lưu theo MÃ ổn định (không phụ thuộc ngôn ngữ). */
export type CheckinAnswers = Partial<Record<CheckinQuestionId, string | number | null>>;
export type CheckinQuestionId = 'feeling' | 'sleepHours' | 'sleepQuality' | 'activityMinutes' | 'stress' | 'symptom' | 'severity';

export type HealthRevisionDto = {
  version: number;
  value: string;
  measured_at: string;
  reason: string | null;
  actor_name: string;
  recorded_at: string;
};

export type HealthRecordDto = {
  record_id: string;
  profile_id: string;
  kind: HealthKind;
  metric: HealthMetric | 'CHECKIN';
  value: string; // huyết áp "118 / 76", số khác "72"; check-in: ""
  unit: string;
  measured_at: string; // ISO có offset
  source: HealthSource;
  actor_name: string;
  version: number;
  revisions: HealthRevisionDto[];
  answers: CheckinAnswers | null;
  questionnaire_version: string | null;
  /** Câu hỏi + nhãn đáp án do back-end trả về (ưu tiên hơn bộ câu mẫu). */
  answer_summary?: [string, string][];
};

export type HealthRecordListResponse = { items: HealthRecordDto[]; next_cursor: string | null };

export type CreateHealthRecordRequest = {
  kind: HealthKind;
  metric: HealthMetric | 'CHECKIN';
  value: string;
  unit: string;
  measured_at: string;
  source: HealthSource;
  /** Lượt hỏi đáp: cùng một entry chỉ lưu một bản ghi (Idempotency-Key + client_entry_id). */
  client_entry_id?: string;
  questionnaire_version?: string;
  answers?: CheckinAnswers;
};

export type AmendHealthRecordRequest = { expected_version: number; value: string; measured_at: string; reason: string };

// ---- Mô hình cho UI ----
export type HealthMeasureDraft = { metric: HealthMetric; value: string; time: string; source: HealthSource };
