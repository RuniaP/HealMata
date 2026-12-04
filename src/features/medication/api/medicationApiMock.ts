import { getActorName } from '../../../utils/actorContext';
import { ApiError } from '../../../services/apiClient';
import type { DoseHistoryItem, ScheduleDto } from '../types';
import type { MedicationApi } from './medicationApi';
import { addDaysTo, dateString, mockState, nextId, occurrencesFor, parseOccurrenceId } from './mockDb';

// API giả lập có cùng hình dạng với Backend Handoff. Quy ước test: tên thuốc chứa "network" → lỗi mạng,
// "timeout" → quá thời gian, "conflict" → 409 VERSION_CONFLICT.
const wait = (ms = 350) => new Promise<void>((r) => setTimeout(r, ms));

function failForName(name: string | undefined) {
  const n = (name ?? '').toLowerCase();
  if (n.includes('network')) throw new ApiError('NETWORK_ERROR');
  if (n.includes('timeout')) throw new ApiError('TIMEOUT_ERROR');
  if (n.includes('conflict')) throw new ApiError('VERSION_CONFLICT', 409);
}

const findSchedule = (profileId: string, scheduleId: string) => {
  const s = mockState.schedules.find((x) => x.profile_id === profileId && x.schedule_id === scheduleId);
  if (!s) throw new ApiError('RESOURCE_NOT_FOUND', 404);
  return s;
};

const remembered = <T>(key: string | undefined, make: () => T): T => {
  if (key && mockState.idempotent.has(key)) return mockState.idempotent.get(key) as T;
  const value = make();
  if (key) mockState.idempotent.set(key, value);
  return value;
};

const strip = ({ stopped_on: _s, ...dto }: ScheduleDto & { stopped_on?: string }): ScheduleDto => dto;

export const medicationApiMock: MedicationApi = {
  async listSchedules(profileId) {
    await wait();
    return { items: mockState.schedules.filter((s) => s.profile_id === profileId).map(strip), next_cursor: null };
  },

  async getSchedule(profileId, scheduleId) {
    await wait(200);
    return strip(findSchedule(profileId, scheduleId));
  },

  async createSchedule(profileId, body, key) {
    await wait();
    failForName(body.medication_name);
    return remembered(key, () => {
      const dto: ScheduleDto = {
        schedule_id: nextId('sch'),
        profile_id: profileId,
        medication_name: body.medication_name,
        instructions: body.instructions,
        recurrence: body.recurrence,
        timezone: body.timezone,
        status: 'ACTIVE',
        version: 1,
        effective_at: new Date().toISOString(),
      };
      mockState.schedules.push(dto);
      return { operation_id: key ?? nextId('op'), operation_status: 'SUCCEEDED', profile_id: profileId, schedule_id: dto.schedule_id, version: 1, status: 'ACTIVE' as const, effective_at: dto.effective_at };
    });
  },

  async updateSchedule(profileId, scheduleId, body, key) {
    await wait();
    failForName(body.medication_name);
    return remembered(key, () => {
      const s = findSchedule(profileId, scheduleId);
      if (s.version !== body.expected_version) throw new ApiError('VERSION_CONFLICT', 409);
      // Backend: lịch đã STOPPED không sửa được (409 RESOURCE_STATE_CONFLICT).
      if (s.status === 'STOPPED') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      if (body.medication_name !== undefined) s.medication_name = body.medication_name;
      if (body.instructions !== undefined) s.instructions = body.instructions;
      if (body.recurrence) s.recurrence = body.recurrence;
      s.version += 1;
      s.effective_at = new Date().toISOString();
      return { operation_id: key ?? nextId('op'), operation_status: 'SUCCEEDED', profile_id: profileId, schedule_id: scheduleId, version: s.version, status: s.status, effective_at: s.effective_at };
    });
  },

  async stopSchedule(profileId, scheduleId, body, key) {
    await wait();
    return remembered(key, () => {
      const s = findSchedule(profileId, scheduleId);
      if (s.version !== body.expected_version) throw new ApiError('VERSION_CONFLICT', 409);
      if (s.status === 'STOPPED') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      s.status = 'STOPPED';
      s.stopped_on = dateString(); // các lần dùng từ hôm nay trở đi bị ngừng; ghi nhận cũ được giữ
      s.version += 1;
      s.effective_at = new Date().toISOString();
      return { operation_id: key ?? nextId('op'), operation_status: 'SUCCEEDED', profile_id: profileId, schedule_id: scheduleId, version: s.version, status: s.status, effective_at: s.effective_at };
    });
  },

  async getDoseOccurrence(profileId, occurrenceId) {
    await wait(200);
    const parsed = parseOccurrenceId(occurrenceId);
    const found = parsed && occurrencesFor(profileId, parsed.date).find((o) => o.occurrence_id === occurrenceId);
    if (!found) throw new ApiError('RESOURCE_NOT_FOUND', 404);
    return found;
  },

  async reportDoseEvent(profileId, occurrenceId, body, key) {
    await wait();
    return remembered(key, () => {
      const parsed = parseOccurrenceId(occurrenceId);
      const occ = parsed && occurrencesFor(profileId, parsed.date).find((o) => o.occurrence_id === occurrenceId);
      if (!occ) throw new ApiError('RESOURCE_NOT_FOUND', 404);
      if (occ.version !== body.expected_version) throw new ApiError('VERSION_CONFLICT', 409);
      // Ghi nhận mới chỉ khi chưa xác nhận; hiệu chỉnh và bỏ xác nhận nhầm chỉ khi đang xác nhận.
      if (body.type === 'CONFIRM_TAKEN' ? occ.status === 'CONFIRMED' : occ.status !== 'CONFIRMED') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      if (body.type !== 'RETRACT_CONFIRMATION' && !body.reported_taken_at) throw new ApiError('VALIDATION_FAILED', 422, { fields: { reported_taken_at: 'REQUIRED' } });
      if (body.type !== 'CONFIRM_TAKEN' && !body.reason?.trim()) throw new ApiError('VALIDATION_FAILED', 422, { fields: { reason: 'REQUIRED' } });
      const list = (mockState.events[occurrenceId] ??= []);
      list.push({
        event_id: nextId('evt'),
        type: body.type,
        reported_taken_at: body.type === 'RETRACT_CONFIRMATION' ? null : (body.reported_taken_at ?? null),
        actor_name: getActorName(),
        created_at: new Date().toISOString(),
        version: list.length + 1,
        reason: body.reason?.trim() || null,
      });
      return {
        operation_id: key ?? nextId('op'),
        operation_status: 'SUCCEEDED',
        profile_id: profileId,
        occurrence_id: occurrenceId,
        version: list.length + 1,
        status: body.type === 'RETRACT_CONFIRMATION' ? ('NOT_REPORTED' as const) : ('CONFIRMED' as const),
      };
    });
  },

  async getDoseHistory(profileId, from, to) {
    await wait();
    const items: DoseHistoryItem[] = [];
    for (let d = from, guard = 0; d <= to && guard < 62; d = addDaysTo(d, 1), guard++) {
      for (const o of occurrencesFor(profileId, d)) {
        if (o.events.length > 0 || d === dateString()) {
          items.push({ occurrence_id: o.occurrence_id, schedule_id: o.schedule_id, medication_name: o.medication_name, scheduled_at: o.scheduled_at, timezone: o.timezone, status: o.status, version: o.version, events: o.events });
        }
      }
    }
    return { items: items.reverse(), next_cursor: null };
  },
};
