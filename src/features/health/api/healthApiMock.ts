import { getActorName } from '../../../utils/actorContext';
import { ApiError } from '../../../services/apiClient';
import { dateInZone } from '../../../utils/dateTime';
import type { HealthRecordDto } from '../types';
import type { HealthApi } from './healthApi';
import { healthMock, nextRecordId } from './mockDb';

// API giả lập. Quy ước test: giá trị lý do sửa chứa "conflict" → 409 VERSION_CONFLICT; "network"/"timeout" → lỗi mạng/quá thời gian.
const wait = (ms = 350) => new Promise<void>((r) => setTimeout(r, ms));
const remembered = <T>(key: string | undefined, make: () => T): T => {
  if (key && healthMock.idempotent.has(key)) return healthMock.idempotent.get(key) as T;
  const value = make();
  if (key) healthMock.idempotent.set(key, value);
  return value;
};
const find = (profileId: string, id: string) => {
  const r = healthMock.records.find((x) => x.profile_id === profileId && x.record_id === id);
  if (!r) throw new ApiError('RESOURCE_NOT_FOUND', 404);
  return r;
};
const failFor = (text: string) => {
  const t = text.toLowerCase();
  if (t.includes('network')) throw new ApiError('NETWORK_ERROR');
  if (t.includes('timeout')) throw new ApiError('TIMEOUT_ERROR');
  if (t.includes('conflict')) throw new ApiError('VERSION_CONFLICT', 409);
};

export const healthApiMock: HealthApi = {
  async listRecords(profileId, from, to) {
    await wait();
    const items = healthMock.records
      .filter((r) => r.profile_id === profileId)
      .filter((r) => {
        const d = dateInZone(r.measured_at, 'Asia/Ho_Chi_Minh');
        return d >= from && d <= to;
      })
      .sort((a, b) => b.measured_at.localeCompare(a.measured_at));
    return { items, next_cursor: null };
  },

  async getRecord(profileId, recordId) {
    await wait(200);
    return find(profileId, recordId);
  },

  async createRecord(profileId, body, key) {
    await wait();
    failFor(body.value);
    return remembered(key, () => {
      // Lượt hỏi đáp cùng client_entry_id chỉ lưu một bản ghi.
      if (body.client_entry_id) {
        const existing = healthMock.records.find((r) => r.profile_id === profileId && (r as HealthRecordDto & { _entry?: string })._entry === body.client_entry_id);
        if (existing) return existing;
      }
      const record: HealthRecordDto & { _entry?: string } = {
        record_id: nextRecordId(),
        profile_id: profileId,
        kind: body.kind,
        metric: body.metric,
        value: body.value,
        unit: body.unit,
        measured_at: body.measured_at,
        source: body.source,
        actor_name: getActorName(),
        version: 1,
        revisions: [],
        answers: body.answers ?? null,
        questionnaire_version: body.questionnaire_version ?? null,
        _entry: body.client_entry_id,
      };
      healthMock.records.unshift(record);
      return record;
    });
  },

  async amendRecord(profileId, recordId, body, key) {
    await wait();
    failFor(body.reason);
    return remembered(key, () => {
      const r = find(profileId, recordId);
      if (r.version !== body.expected_version) throw new ApiError('VERSION_CONFLICT', 409);
      if (r.kind !== 'MEASUREMENT') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      // Giữ bản gốc trong revisions để xem "trước / sau".
      r.revisions.push({ version: r.version, value: r.value, measured_at: r.measured_at, reason: body.reason, actor_name: r.actor_name, recorded_at: new Date().toISOString() }); // bản trước + lý do sửa
      r.value = body.value;
      r.measured_at = body.measured_at;
      r.version += 1;
      return r;
    });
  },
};
