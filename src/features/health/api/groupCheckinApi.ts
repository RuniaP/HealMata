// Flow 04 của back-end nhóm: phiên hỏi đáp AI (câu hỏi động do server chọn).
import { apiClient, createIdempotencyKey } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';

export type BeQuestion = { question_id: string; prompt: string; input_type: string; options: { code: string; numeric_value?: number; label: string }[] };
export type BeAnswer = { question_id: string; prompt: string; answer_code?: string | null; answer_label: string; skipped: boolean };
export type BeSession = {
  session_id: string; status: string; version: number; answered_count: number; total_active_questions: number;
  ready_for_review: boolean; next_question: BeQuestion | null; answers: BeAnswer[];
};

const root = (p: string) => `/profiles/${encodeURIComponent(p)}/check-ins`;
const auth = async (extra: object = {}) => ({ requiresAuth: true, accessToken: await tokenStorageService.getAccessToken(), ...extra });
const write = () => auth({ idempotencyKey: createIdempotencyKey() });

export const groupCheckinApi = {
  create: async (p: string) => apiClient.post<BeSession>(root(p), { locale: 'vi' }, await write()),
  get: async (p: string, id: string) => apiClient.get<BeSession>(`${root(p)}/${encodeURIComponent(id)}`, await auth({ query: { locale: 'vi' } })),
  answer: async (p: string, id: string, body: { question_id: string; answer_code?: string; skipped: boolean; expected_version: number }) =>
    apiClient.post<BeSession>(`${root(p)}/${encodeURIComponent(id)}/answers`, { ...body, locale: 'vi' }, await write()),
  submit: async (p: string, id: string, body: { expected_version: number; reported_at: string }) =>
    apiClient.post<{ status: string; health_record_id: string | null }>(`${root(p)}/${encodeURIComponent(id)}/submit`, { ...body, locale: 'vi' }, await write()),
};
