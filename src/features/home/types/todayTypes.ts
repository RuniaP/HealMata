// Backend Handoff mục 05: GET /v1/profiles/{profileId}/today?date=YYYY-MM-DD. Hình dạng response là GIẢ ĐỊNH, cần đối chiếu.
export type TodayOccurrenceDto = {
  occurrence_id: string;
  schedule_id: string;
  medication_name: string;
  instructions: string | null;
  scheduled_at: string; // ISO UTC
  /** CONFIRMED khi có xác nhận hợp lệ; còn lại hiển thị "Chưa xác nhận". */
  report_status: string;
  version: number;
};

export type TodayResponse = {
  profile_id: string;
  date: string;
  timezone: string;
  occurrences: TodayOccurrenceDto[];
  health_record_count: number;
  reminders_enabled: boolean;
};

/** Dữ liệu màn Hôm nay sau khi chuyển cho UI. */
export type TodayDose = { id: string; name: string; time: string; instruction: string; confirmed: boolean };
export type TodaySummary = { doses: TodayDose[]; healthRecordCount: number; remindersEnabled: boolean };
