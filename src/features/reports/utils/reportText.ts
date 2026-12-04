import type { ReportDto } from '../types';

/** Lời văn của báo cáo (theo prototype). Tóm tắt theo dữ liệu; không chẩn đoán, không điểm sức khỏe, không lời khuyên điều trị. */
export const R = {
  mockLabel: 'Phân tích trên máy · Từ câu trả lời đã lưu',
  title: 'Báo cáo sức khỏe',
  overview: 'Tổng quan trong kỳ',
  findings: 'Điểm đáng chú ý',
  focus: 'Trọng tâm theo dõi',
  focusText: 'Tiếp tục ghi cảm nhận, giấc ngủ và biểu hiện để có thể đối chiếu giữa các kỳ.',
  scoreTitle: 'Điểm theo dõi mẫu',
  scoreNote: 'Thang điểm minh họa từ câu trả lời tự báo. Công thức nằm trong phần nguồn báo cáo.',
  notEnough: 'Chưa đủ dữ liệu',
  categories: ['Giấc ngủ', 'Vận động', 'Cảm nhận', 'Cân bằng căng thẳng'],
  trendTitle: 'Xu hướng theo thời gian',
  sleepChart: 'Thời lượng ngủ tự báo (giờ)',
  feelingChart: 'Cảm nhận tự báo · thang 1–5',
  symptomChart: 'Số ngày ghi nhận biểu hiện',
  coverageNote: 'Ngày trống được giữ nguyên. Các số trung bình dùng những câu trả lời hợp lệ trong kỳ.',
  comparisonMissing: 'Cần ít nhất 3 ngày trả lời về giấc ngủ ở mỗi kỳ để hiển thị so sánh.',
  signals: 'Tín hiệu cần theo dõi',
  signalsText: 'Đối chiếu các ngày có biểu hiện với giấc ngủ và mức căng thẳng tự báo trong bảng nguồn.',
  prediction: 'Theo dõi trong kỳ tới',
  predictionText: 'Ghi lại thời điểm và mức khó chịu nếu biểu hiện lặp lại, để bổ sung thông tin khi trao đổi với chuyên gia.',
  clinicalNote: 'Nội dung được tổng hợp từ câu trả lời tự báo, không phải chẩn đoán hay lời khuyên điều trị.',
  factors: 'Yếu tố xuất hiện cùng nhau',
  factorsNote: 'Cần thêm thông tin và đánh giá chuyên môn để giải thích nguyên nhân.',
  plan: 'Kế hoạch theo dõi cá nhân',
  shortTerm: 'Trong 7 ngày tới',
  longTerm: 'Theo dõi dài hơn',
  plan1: 'Chọn một thời điểm thuận tiện để hoàn thành lượt hỏi đáp hằng ngày.',
  plan2: 'Ghi thêm thời điểm xuất hiện và mức khó chịu của biểu hiện bạn muốn theo dõi.',
  plan3: 'So sánh báo cáo 30, 60 và 90 ngày khi có đủ dữ liệu.',
  plan4: 'Chọn những thay đổi và câu hỏi bạn muốn trao đổi với bác sĩ.',
  forward: 'Sức khỏe của bạn trong thời gian tới',
  forwardText: 'Tiếp tục ghi nhận để báo cáo kỳ sau có thêm thông tin. Mỗi bản báo cáo đã lưu giữ nguyên dữ liệu tại thời điểm tạo.',
  sources: 'Dữ liệu và cách tổng hợp',
  sourceNote: 'Biểu đồ dùng giá trị hợp lệ gần nhất cho từng câu trong ngày. Số ngày có biểu hiện tính trên toàn bộ lượt trả lời. Bản báo cáo giữ danh sách lượt nguồn.',
  scoreFormula: 'Điểm mẫu lấy trung bình của chất lượng ngủ, vận động, cảm nhận và mức căng thẳng đã quy về 0–100. Mốc vận động 30 phút là tham số minh họa.',
  snapshotNote: 'Bản đã lưu giữ nguyên dữ liệu và nội dung. Tạo báo cáo mới để lấy dữ liệu vừa cập nhật.',
  healthRequired: 'Chọn dữ liệu sức khỏe để tạo báo cáo.',
  noData: 'Chưa có câu trả lời trong khoảng thời gian này.',
  symptoms: { headache: 'Đau đầu', fatigue: 'Mệt mỏi', other: 'Khó chịu khác' } as Record<string, string>,
} as const;

/** Số thập phân kiểu Việt Nam, 1 chữ số: 6,9. */
export const fmt = (v: number | null) => (v === null ? '—' : String(Number(v.toFixed(1))).replace('.', ','));

export const periodLabel = (days: number) => `${days} ngày`;
export const rangeLabel = (r: { from: string; to: string }) => `${r.from} – ${r.to}`;
export const coverageLabel = (covered: number, total: number) => `${covered} / ${total} ngày có dữ liệu hỏi đáp`;
export const overviewText = (days: number, records: number, covered: number) =>
  `Trong ${days} ngày được chọn, bạn có ${records} lượt hỏi đáp trên ${covered} ngày. Các nội dung bên dưới được tổng hợp từ những câu trả lời đã lưu.`;
export const sleepAverageText = (avg: number, count: number) => `Thời lượng ngủ tự báo trung bình ${fmt(avg)} giờ từ ${count} ngày trả lời.`;
export const symptomDaysText = (n: number) => `Có ghi nhận đau đầu trong ${n} ngày có dữ liệu.`;
export const fatigueDaysText = (n: number) => `Có ghi nhận mệt mỏi trong ${n} ngày có dữ liệu.`;
export const cooccurrenceText = (n: number) => `Trong ${n} ngày, biểu hiện được ghi cùng mức căng thẳng tự báo 4 hoặc 5. Hai thông tin này cùng xuất hiện trong dữ liệu.`;

/** So sánh giấc ngủ với kỳ liền trước có cùng độ dài (cần ít nhất 3 ngày có dữ liệu ở mỗi kỳ). */
export function sleepComparison(report: Pick<ReportDto, 'analysis' | 'previous'>): string {
  const a = report.analysis;
  const p = report.previous;
  if (!a || !p || a.sleep === null || p.sleep === null || a.sleepCount < 3 || p.sleepCount < 3) return R.comparisonMissing;
  const delta = a.sleep - p.sleep;
  return `Thời lượng ngủ trung bình thay đổi ${delta > 0 ? '+' : ''}${fmt(delta)} giờ so với kỳ trước có cùng độ dài.`;
}

export const symptomLabel = (code: string) => R.symptoms[code] ?? code;
export const dailySymptomText = (d: { symptoms: string[]; noSymptom: boolean }) => (d.symptoms.length ? d.symptoms.map(symptomLabel).join(', ') : d.noSymptom ? 'Không có' : '—');
