// Phân tích theo kỳ và báo cáo (prototype Flow 12). Phân tích chạy trên máy từ các lượt hỏi đáp đã lưu (không dùng mô hình AI thật);
// backend chưa có hợp đồng báo cáo nên chưa có job phía server (xem docs/reports-notes.md).

export type ReportStatus = 'PROCESSING' | 'READY' | 'FAILED';

/** Tổng hợp một ngày: mỗi câu lấy câu trả lời hợp lệ gần nhất trong ngày; biểu hiện gộp mọi lượt trong ngày. */
export type DailySummary = {
  date: string;
  sleepHours: number | null;
  sleepQuality: number | null;
  activityMinutes: number | null;
  feeling: number | null;
  stress: number | null;
  symptoms: string[];
  /** Có trả lời "không có biểu hiện muốn ghi". */
  noSymptom: boolean;
};

export type ReportRange = { from: string; to: string; days: number };

export type ReportAnalysis = {
  range: ReportRange;
  /** Số lượt hỏi đáp trong kỳ. */
  records: number;
  /** Số ngày có dữ liệu hỏi đáp. */
  covered: number;
  sleep: number | null;
  sleepCount: number;
  headaches: number;
  fatigue: number;
  /** Số ngày có biểu hiện được ghi cùng mức căng thẳng tự báo 4 hoặc 5. */
  cooccurrence: number;
  /** Giấc ngủ, vận động, cảm nhận, cân bằng căng thẳng (0–100), null nếu chưa có dữ liệu. */
  categoryScores: (number | null)[];
  score: number | null;
  daily: DailySummary[];
};

export type PreviousSummary = { sleep: number | null; sleepCount: number };
export type MedicineSummary = { schedules: number; events: number };
export type ReportScope = { days: number; from: string; to: string; medicines: boolean };

export type ReportDto = {
  id: string;
  status: ReportStatus;
  profileId: string;
  ownerName: string;
  timezone: string;
  createdAt: string;
  analyzer: string;
  scope: ReportScope;
  analysis: ReportAnalysis | null;
  previous: PreviousSummary | null;
  medicine: MedicineSummary | null;
  /** Mã các bản ghi hỏi đáp làm nguồn (bản ghi gốc vẫn nằm trong lịch sử sức khỏe). */
  sourceRecordIds: string[];
  error?: string;
};

export type CreateReportInput = { profileId: string; ownerName: string; timezone: string; scope: ReportScope };
