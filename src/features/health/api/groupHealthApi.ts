import { getApiLocale } from '../../../i18n/language';
// Flow 04 của back-end nhóm (API_HANDOFF_FRONTEND, phần 4): số đo nhập tay, lịch sử, hiệu chỉnh.
import { apiClient, createIdempotencyKey } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import type { CheckinAnswers, HealthMetric, HealthRecordDto, HealthRevisionDto, HealthSource } from '../types';
import type { HealthApi } from './healthApi';

type BeAnswer = { question_id: string; prompt?: string; answer_code?: string | null; numeric_value?: number | null; answer_label?: string; skipped?: boolean };
type BeRevision = { version: number; actor_account_id: string; new_payload: string; reason?: string; created_at: string };
type BeRecord = {
  id: string; record_type: string; metric_type: string; value_primary?: number | null; value_secondary?: number | null; unit?: string;
  source: string; recorded_for_at: string; version: number; answers?: BeAnswer[]; revisions?: BeRevision[];
};

const root = (p: string) => `/profiles/${encodeURIComponent(p)}/health-records`;
const auth = async (extra: object = {}) => ({ requiresAuth: true, accessToken: await tokenStorageService.getAccessToken(), ...extra });
const num = (n: number) => String(Math.round(n * 100) / 100);
const valueText = (metric: string, a?: number | null, b?: number | null) => (a == null ? '' : metric === 'BLOOD_PRESSURE' && b != null ? `${num(a)} / ${num(b)}` : num(a));

function toRevision(r: BeRevision, metric: string): HealthRevisionDto {
  let p: { value_primary?: number; value_secondary?: number; recorded_for_at?: string } = {};
  try {
    p = JSON.parse(r.new_payload);
  } catch {
    /* payload hỏng: hiển thị trống */
  }
  return { version: r.version, value: valueText(metric, p.value_primary, p.value_secondary), measured_at: p.recorded_for_at ?? r.created_at, reason: r.reason ?? null, actor_name: 'Bạn', recorded_at: r.created_at };
}

export function toHealthRecord(profileId: string, r: BeRecord): HealthRecordDto {
  const checkin = r.record_type === 'CHECKIN';
  const answers: CheckinAnswers | null = checkin ? Object.fromEntries((r.answers ?? []).map((a) => [a.question_id, a.numeric_value ?? a.answer_code ?? null])) : null;
  return {
    record_id: r.id,
    profile_id: profileId,
    kind: checkin ? 'CHECKIN' : 'MEASUREMENT',
    metric: (checkin ? 'CHECKIN' : r.metric_type) as HealthRecordDto['metric'],
    value: checkin ? '' : valueText(r.metric_type, r.value_primary, r.value_secondary),
    unit: checkin ? '' : r.unit ?? '',
    measured_at: r.recorded_for_at,
    source: (checkin ? 'SELF_REPORT' : r.source === 'SELF_REPORTED' ? 'SELF_ENTRY' : r.source) as HealthSource,
    actor_name: 'Bạn',
    version: r.version,
    revisions: [...(r.revisions ?? [])].sort((a, b) => a.version - b.version).map((x) => toRevision(x, r.metric_type)),
    answers,
    answer_summary: checkin ? (r.answers ?? []).map((a): [string, string] => [a.prompt ?? a.question_id, a.skipped ? 'Đã bỏ qua' : a.answer_label ?? '']) : undefined,
    questionnaire_version: checkin ? 'v1' : null,
  };
}

// "118 / 76" hoặc "36,6" -> số theo API.
function parseValue(metric: string, value: string) {
  const [a, b] = value.replace(/,/g, '.').split('/').map((s) => parseFloat(s.trim()));
  return { value_primary: a, ...(metric === 'BLOOD_PRESSURE' && Number.isFinite(b) ? { value_secondary: b } : {}) };
}

export const groupHealthApi: HealthApi = {
  async listRecords(p, from, to) {
    const items: BeRecord[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < 5; page += 1) {
      const res = await apiClient.get<{ items: BeRecord[]; next_cursor?: string | null; has_more?: boolean }>(root(p), await auth({ query: { from, to, limit: 100, ...(cursor ? { cursor } : {}) } }));
      items.push(...(res.items ?? []));
      cursor = res.has_more && res.next_cursor ? res.next_cursor : undefined;
      if (!cursor) break;
    }
    return { items: items.map((r) => toHealthRecord(p, r)), next_cursor: null };
  },
  async getRecord(p, id) {
    return toHealthRecord(p, await apiClient.get<BeRecord>(`${root(p)}/${encodeURIComponent(id)}`, await auth({ query: { locale: getApiLocale() } })));
  },
  async createRecord(p, body, key) {
    const res = await apiClient.post<BeRecord>(
      root(p),
      { metric_type: body.metric, ...parseValue(body.metric, body.value), unit: body.unit, recorded_for_at: body.measured_at, source: body.source },
      await auth({ idempotencyKey: key ?? createIdempotencyKey() }),
    );
    return toHealthRecord(p, res);
  },
  async amendRecord(p, id, body, key) {
    const current = await apiClient.get<BeRecord>(`${root(p)}/${encodeURIComponent(id)}`, await auth());
    const res = await apiClient.patch<BeRecord>(
      `${root(p)}/${encodeURIComponent(id)}`,
      { expected_version: body.expected_version, ...parseValue(current.metric_type, body.value), recorded_for_at: body.measured_at, reason: body.reason },
      await auth({ idempotencyKey: key ?? createIdempotencyKey() }),
    );
    return toHealthRecord(p, res);
  },
};
