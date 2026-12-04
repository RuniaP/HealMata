import type { CheckinAnswers, CheckinQuestionId, HealthMetric, HealthRecordDto, HealthSource } from '../types';

export const METRICS: { value: HealthMetric; label: string; unit: string; hint: string }[] = [
  { value: 'BLOOD_PRESSURE', label: 'Huyết áp', unit: 'mmHg', hint: 'Ví dụ 118 / 76' },
  { value: 'HEART_RATE', label: 'Nhịp tim', unit: 'bpm', hint: 'Ví dụ 72' },
  { value: 'WEIGHT', label: 'Cân nặng', unit: 'kg', hint: 'Ví dụ 54,5' },
  { value: 'TEMPERATURE', label: 'Nhiệt độ', unit: '°C', hint: 'Ví dụ 36,6' },
];

export const SOURCES: { value: HealthSource; label: string }[] = [
  { value: 'SELF_ENTRY', label: 'Tự nhập' },
  { value: 'EXTERNAL_DEVICE', label: 'Thiết bị đo ngoài app' },
  { value: 'CAREGIVER_ENTRY', label: 'Người thân nhập hộ' },
];

export const sourceLabel = (s: HealthSource) =>
  s === 'SELF_REPORT' ? 'Tự báo' : SOURCES.find((x) => x.value === s)?.label ?? s;

export const metricMeta = (m: HealthMetric) => METRICS.find((x) => x.value === m) ?? METRICS[0];
export const recordTitle = (r: Pick<HealthRecordDto, 'kind' | 'metric'>) =>
  r.kind === 'CHECKIN' ? 'AI hỏi đáp' : metricMeta(r.metric as HealthMetric).label;
export const recordValueText = (r: Pick<HealthRecordDto, 'kind' | 'value' | 'unit'>) =>
  r.kind === 'CHECKIN' ? 'Lượt hỏi đáp sức khỏe' : `${r.value}${r.unit ? ` ${r.unit}` : ''}`;

// ---- Ngân hàng câu hỏi AI hỏi thăm (prototype ai-health.js, questionnaireVersion demo-1) ----
export const QUESTIONNAIRE_VERSION = 'demo-1';
export type CheckinQuestion = { id: CheckinQuestionId; title: string; options: { code: string | number; label: string }[] };

const scale = (labels: string[]) => labels.map((label, i) => ({ code: i + 1, label }));

export const CHECKIN_QUESTIONS: CheckinQuestion[] = [
  { id: 'feeling', title: 'Hôm nay bạn cảm thấy thế nào?', options: [
    { code: 5, label: 'Rất khỏe khoắn' }, { code: 4, label: 'Khá thoải mái' }, { code: 3, label: 'Bình thường' }, { code: 2, label: 'Hơi mệt' }, { code: 1, label: 'Rất mệt' } ] },
  { id: 'sleepHours', title: 'Đêm qua bạn ngủ khoảng bao lâu?', options: [4, 5, 6, 7, 8, 9].map((h) => ({ code: h, label: `${h} giờ` })) },
  { id: 'sleepQuality', title: 'Bạn thấy giấc ngủ đêm qua thế nào?', options: scale(['Rất khó ngủ', 'Ngủ chưa ngon', 'Tạm ổn', 'Ngủ khá ngon', 'Rất ngon giấc']) },
  { id: 'activityMinutes', title: 'Hôm nay bạn vận động khoảng bao lâu?', options: [0, 15, 30, 45, 60].map((m) => ({ code: m, label: `${m} phút` })) },
  { id: 'stress', title: 'Mức căng thẳng bạn cảm nhận hôm nay?', options: scale(['Rất thư giãn', 'Ít căng thẳng', 'Căng thẳng vừa', 'Khá căng thẳng', 'Rất căng thẳng']) },
  { id: 'symptom', title: 'Bạn muốn ghi lại biểu hiện nào hôm nay?', options: [
    { code: 'none', label: 'Không có biểu hiện muốn ghi' }, { code: 'headache', label: 'Đau đầu' }, { code: 'fatigue', label: 'Mệt mỏi' }, { code: 'other', label: 'Khó chịu khác' } ] },
  { id: 'severity', title: 'Biểu hiện đó gây khó chịu ở mức nào?', options: scale(['Rất nhẹ', 'Nhẹ', 'Vừa', 'Khá nhiều', 'Rất nhiều']) },
];

/** Câu hỏi đang áp dụng: chỉ hỏi mức khó chịu khi đã chọn một biểu hiện (khác "none"). */
export function activeQuestions(answers: CheckinAnswers): CheckinQuestion[] {
  const symptom = answers.symptom;
  return symptom && symptom !== 'none' ? CHECKIN_QUESTIONS : CHECKIN_QUESTIONS.slice(0, 6);
}

export function answerLabel(q: CheckinQuestion, answer: string | number | null | undefined): string {
  if (answer === undefined || answer === null) return 'Đã bỏ qua';
  return q.options.find((o) => String(o.code) === String(answer))?.label ?? 'Đã bỏ qua';
}

export const answerSummaryRows = (answers: CheckinAnswers): [string, string][] =>
  activeQuestions(answers).map((q) => [q.title, answerLabel(q, answers[q.id])]);
