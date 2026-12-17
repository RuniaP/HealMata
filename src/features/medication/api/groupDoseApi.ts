// Flow 03 của back-end nhóm (API_HANDOFF_FRONTEND, phần 3): Hôm nay, lần dùng, ghi nhận, lịch sử.
import { apiClient } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import { createIdempotencyKey } from '../../../services/apiClient';
import type { DoseEventDto, DoseEventRequest, DoseHistoryItem, DoseOccurrenceDto } from '../types';
import type { MedicationApi } from './medicationApi';

type Report = 'UNCONFIRMED' | 'CONFIRMED' | 'SKIPPED';
type BeEvent = { event_id: string; type: string; reported_taken_at?: string | null; recorded_at: string; note?: string | null };
type BeOccurrence = Omit<DoseOccurrenceDto, 'status' | 'events' | 'current_event' | 'profile_id'> & { report_status: Report; events?: BeEvent[] };
type BeHistory = BeEvent & { occurrence_id: string; schedule_id: string; medication_name: string; scheduled_at: string; timezone: string };

const TYPE: Record<string, string> = { AMEND: 'AMEND_TAKEN', UNCONFIRM: 'RETRACT_CONFIRMATION' };
const ACTIONS: Record<Report, string[]> = { UNCONFIRMED: ['CONFIRM_TAKEN'], CONFIRMED: ['AMEND_TAKEN', 'RETRACT_CONFIRMATION'], SKIPPED: [] };
const statusOf = (r: Report) => (r === 'CONFIRMED' ? 'CONFIRMED' : 'NOT_REPORTED') as DoseOccurrenceDto['status'];
const root = (p: string) => `/profiles/${encodeURIComponent(p)}`;
const auth = async () => ({ requiresAuth: true, accessToken: await tokenStorageService.getAccessToken() });

const eventFrom = (e: BeEvent, version: number): DoseEventDto => ({
  event_id: e.event_id,
  type: TYPE[e.type] ?? e.type,
  reported_taken_at: e.reported_taken_at ?? null,
  actor_name: 'Bạn', // API chỉ cho chủ hồ sơ thao tác và chỉ trả id tài khoản
  created_at: e.recorded_at,
  version,
  reason: e.note ?? null,
});

export async function getGroupToday(profileId: string, date: string) {
  return apiClient.get<{ date: string; timezone: string; items: BeOccurrence[] }>(`${root(profileId)}/today`, { ...(await auth()), query: { date } });
}

const getDoseOccurrence: MedicationApi['getDoseOccurrence'] = async (p, id) => {
  const o = await apiClient.get<BeOccurrence>(`${root(p)}/dose-occurrences/${encodeURIComponent(id)}`, await auth());
  // Server trả mới nhất trước; app dùng cũ trước.
  const events = [...(o.events ?? [])].reverse().map((e, i) => eventFrom(e, i + 2));
  return {
    ...o,
    profile_id: p,
    status: statusOf(o.report_status),
    events,
    current_event: o.report_status === 'UNCONFIRMED' ? null : (events[events.length - 1] ?? null),
    allowed_actions: ACTIONS[o.report_status] ?? [],
  };
};

const bodies = new Map<string, object>();

const reportDoseEvent: MedicationApi['reportDoseEvent'] = async (p, id, body: DoseEventRequest, givenKey) => {
  const key = givenKey ?? createIdempotencyKey();
  let payload = bodies.get(key);
  if (!payload) {
    const confirm = body.type === 'CONFIRM_TAKEN';
    const target = confirm ? undefined : (await getDoseOccurrence(p, id)).current_event?.event_id;
    payload = {
      type: body.type === 'AMEND_TAKEN' ? 'AMEND' : body.type === 'RETRACT_CONFIRMATION' ? 'UNCONFIRM' : body.type,
      expected_version: body.expected_version,
      ...(body.reported_taken_at ? { reported_taken_at: body.reported_taken_at } : {}),
      ...(body.reason ? { note: body.reason } : {}),
      ...(target ? { target_event_id: target } : {}),
    };
    bodies.set(key, payload);
  }
  const res = await apiClient.post<{ operation_id: string; operation_status: string; occurrence_version: number; report_status: Report }>(
    `${root(p)}/dose-occurrences/${encodeURIComponent(id)}/events`,
    payload,
    { ...(await auth()), idempotencyKey: key },
  );
  return { operation_id: res.operation_id, operation_status: res.operation_status, profile_id: p, occurrence_id: id, version: res.occurrence_version, status: statusOf(res.report_status) };
};

const getDoseHistory: MedicationApi['getDoseHistory'] = async (p, from, to) => {
  const rows: BeHistory[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 5; page += 1) {
    const res = await apiClient.get<{ items: BeHistory[]; pagination?: { next_cursor?: string; has_more: boolean } }>(`${root(p)}/dose-history`, {
      ...(await auth()),
      query: { from, to, limit: 100, ...(cursor ? { cursor } : {}) },
    });
    rows.push(...(res.items ?? []));
    cursor = res.pagination?.has_more ? res.pagination.next_cursor : undefined;
    if (!cursor) break;
  }
  // Server trả từng sự kiện; app hiển thị theo lần dùng.
  const map = new Map<string, DoseHistoryItem>();
  for (const e of rows.reverse()) {
    const item = map.get(e.occurrence_id) ?? {
      occurrence_id: e.occurrence_id, schedule_id: e.schedule_id, medication_name: e.medication_name,
      scheduled_at: e.scheduled_at, timezone: e.timezone, status: 'NOT_REPORTED' as const, version: 1, events: [],
    };
    item.version += 1;
    item.events.push(eventFrom(e, item.version));
    item.status = e.type === 'CONFIRM_TAKEN' || e.type === 'AMEND' ? 'CONFIRMED' : 'NOT_REPORTED';
    map.set(e.occurrence_id, item);
  }
  return { items: [...map.values()].sort((a, b) => b.scheduled_at.localeCompare(a.scheduled_at)), next_cursor: null };
};

export const groupDoseApi = { getDoseOccurrence, reportDoseEvent, getDoseHistory };
