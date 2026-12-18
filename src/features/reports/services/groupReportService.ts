import { getApiLocale } from '../../../i18n/language';
// Flow 12 của back-end nhóm: tạo job báo cáo AI, poll trạng thái, đọc báo cáo đã lưu trên server.
import { apiClient, createIdempotencyKey } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import { useAuthStore } from '../../auth/stores/authStore';
import type { AiSections, CreateReportInput, ReportDto, ReportStatus } from '../types';
import type { ReportBlobStore } from './reportStorage';
import { toReportAnalysis } from './groupAnalysisApi';

type BeDetail = {
  report_id: string; status: string; period_days: number; from_date: string; to_date: string; timezone: string; created_at: string;
  snapshot?: {
    medication?: { schedules_count: number; taken_count: number; skipped_count: number } | null;
    health?: { analysis: Parameters<typeof toReportAnalysis>[1] & { period_comparison?: { previous_sleep_avg: number | null; previous_answered_days: number } } } | null;
    scope?: { medication: boolean };
  };
  sections?: {
    overview: { summary: string; key_focus: string };
    signals_and_cooccurring_factors: { title: string; detail: string; needs_more_data: boolean }[];
    tracking_plan: { next_7_days: string[]; longer_term: string[] };
    specialist_next_steps: { discussion_questions: string[]; disclaimer: string };
  };
  provenance?: { generation_source: string; model_version?: string; source_ids: string[] };
  error_message?: string;
};
type BeListItem = { report_id: string; period_days: number; from_date: string; to_date: string; status: string; include_medication: boolean; created_at: string };

const STATUS: Record<string, ReportStatus> = { READY: 'READY', FAILED: 'FAILED' };
const status = (s: string): ReportStatus => STATUS[s] ?? 'PROCESSING';
const root = (p: string) => `/profiles/${encodeURIComponent(p)}/reports`;
const auth = async (extra: object = {}) => ({ requiresAuth: true, accessToken: await tokenStorageService.getAccessToken(), ...extra });
const activeProfileId = () => useAuthStore.getState().currentUser?.activeProfileId ?? null;
const HIDE = 'hide_';

export function createGroupReportService(base: { blobs: ReportBlobStore }) {
  const profileOf = new Map<string, string>();

  const ai = (s: NonNullable<BeDetail['sections']>): AiSections => ({
    summary: s.overview.summary, keyFocus: s.overview.key_focus,
    signals: s.signals_and_cooccurring_factors.map((x) => ({ title: x.title, detail: x.detail, needsMoreData: x.needs_more_data })),
    next7Days: s.tracking_plan.next_7_days, longerTerm: s.tracking_plan.longer_term,
    questions: s.specialist_next_steps.discussion_questions, disclaimer: s.specialist_next_steps.disclaimer,
  });

  function toReport(profileId: string, owner: string, d: BeDetail): ReportDto {
    const range = { from: d.from_date, to: d.to_date, days: d.period_days };
    const a = d.snapshot?.health?.analysis;
    const m = d.snapshot?.medication;
    const cmp = a?.period_comparison;
    return {
      id: d.report_id, status: status(d.status), profileId, ownerName: owner, timezone: d.timezone, createdAt: d.created_at,
      analyzer: d.provenance ? `${d.provenance.generation_source}${d.provenance.model_version ? ` ${d.provenance.model_version}` : ''}` : 'server',
      scope: { ...range, medicines: !!d.snapshot?.scope?.medication },
      analysis: a ? toReportAnalysis(range, a) : null,
      previous: cmp ? { sleep: cmp.previous_sleep_avg, sleepCount: cmp.previous_answered_days } : null,
      medicine: m ? { schedules: m.schedules_count, events: m.taken_count + m.skipped_count } : null,
      sourceRecordIds: d.provenance?.source_ids ?? [],
      ai: d.sections ? ai(d.sections) : undefined,
      error: d.status === 'FAILED' ? d.error_message || 'Chưa tạo được báo cáo. Hãy tạo lại.' : undefined,
    };
  }

  const ownerName = () => useAuthStore.getState().currentUser?.profiles.find((p) => p.profileId === activeProfileId())?.displayName ?? '';
  const hidden = async (accountId: string, id: string) => !!(await base.blobs.get(accountId, HIDE + id));

  return {
    async create(_accountId: string, input: CreateReportInput): Promise<ReportDto> {
      const res = await apiClient.post<{ report_id: string }>(
        root(input.profileId),
        { period_days: input.scope.days, end_date: input.scope.to, locale: getApiLocale(), scope: { health: true, medication: input.scope.medicines } },
        await auth({ idempotencyKey: createIdempotencyKey() }),
      );
      profileOf.set(res.report_id, input.profileId);
      return {
        id: res.report_id, status: 'PROCESSING', profileId: input.profileId, ownerName: input.ownerName, timezone: input.timezone, createdAt: new Date().toISOString(),
        analyzer: 'server', scope: input.scope, analysis: null, previous: null, medicine: null, sourceRecordIds: [],
      };
    },
    async list(accountId: string): Promise<ReportDto[]> {
      const p = activeProfileId();
      if (!p) return [];
      const res = await apiClient.get<{ items: BeListItem[] }>(root(p), await auth({ query: { limit: 20 } }));
      const out: ReportDto[] = [];
      for (const i of res.items ?? []) {
        profileOf.set(i.report_id, p);
        if (await hidden(accountId, i.report_id)) continue;
        out.push({
          id: i.report_id, status: status(i.status), profileId: p, ownerName: ownerName(), timezone: 'Asia/Ho_Chi_Minh', createdAt: i.created_at, analyzer: 'server',
          scope: { days: i.period_days, from: i.from_date, to: i.to_date, medicines: i.include_medication }, analysis: null, previous: null, medicine: null, sourceRecordIds: [],
        });
      }
      return out;
    },
    async get(accountId: string, id: string): Promise<ReportDto | null> {
      const p = profileOf.get(id) ?? activeProfileId();
      if (!p || (await hidden(accountId, id))) return null;
      const d = await apiClient.get<BeDetail>(`${root(p)}/${encodeURIComponent(id)}`, await auth({ query: { locale: getApiLocale() } }));
      return toReport(p, ownerName(), d);
    },
    /** Back-end chưa có API xóa: báo cáo chỉ được ẩn khỏi danh sách trên máy này. */
    remove: (accountId: string, id: string) => base.blobs.put(accountId, HIDE + id, '1'),
    removeAll: async (accountId: string) => {
      for (const id of await base.blobs.list(accountId)) await base.blobs.remove(accountId, id);
    },
    settled: async () => undefined,
  };
}
