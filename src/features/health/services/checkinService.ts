import { zonedDateTimeToIso, todayDateString } from '../../../utils/dateTime';
import { healthService } from './healthService';
import type { CreateHealthRecordRequest, HealthRecordDto } from '../types';
import type { CheckinDraft } from '../stores';
import { QUESTIONNAIRE_VERSION } from '../utils/healthMeta';

/**
 * Lưu một lượt AI hỏi thăm. Idempotency-Key và client_entry_id đều là entryId nên gửi lại sau khi "chưa rõ kết quả"
 * không tạo bản ghi thứ hai (prototype: _requestKey = entryId).
 */
export function buildCheckinRequest(timeZone: string, draft: CheckinDraft): CreateHealthRecordRequest {
  return {
    kind: 'CHECKIN',
    metric: 'CHECKIN',
    value: '',
    unit: '',
    measured_at: zonedDateTimeToIso(todayDateString(), draft.time, timeZone),
    source: 'SELF_REPORT',
    client_entry_id: draft.entryId,
    questionnaire_version: QUESTIONNAIRE_VERSION,
    answers: draft.answers,
  };
}

export function saveCheckinEntry(profileId: string, timeZone: string, draft: CheckinDraft): Promise<HealthRecordDto> {
  return healthService.createRecord(profileId, buildCheckinRequest(timeZone, draft), draft.entryId);
}
