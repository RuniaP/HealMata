// Việc chăm sóc và bàn giao (prototype Flow 11). Backend chưa có hợp đồng: xem docs/care-api-assumptions.md.

export type CarePerson = { id: string; name: string };

export type CareTaskStatus = 'PENDING_ACCEPT' | 'ACCEPTED' | 'NEEDS_REASSIGN' | 'COMPLETED' | 'CANCELLED';

/** Việc người xem được phép làm với việc này (server tính theo người gọi, app chỉ bật hoặc tắt nút theo đây). */
export type CareAction = 'ACCEPT' | 'DECLINE' | 'COMPLETE' | 'REQUEST_HANDOFF' | 'ACCEPT_HANDOFF' | 'DECLINE_HANDOFF' | 'REASSIGN' | 'CANCEL';

export type CareRole = 'OWNER' | 'ASSIGNEE' | 'INVITEE' | 'HANDOFF_RECIPIENT' | 'VIEWER';

export type CareHandoff = { sender: CarePerson; recipient: CarePerson; note: string; status: 'PENDING' };
export type CareHistoryEvent = { at: string; text: string };

export type CareTaskDto = {
  task_id: string;
  profile_id: string;
  /** Người được chăm sóc (chủ hồ sơ). */
  profile_name: string;
  title: string;
  note: string;
  due_at: string | null;
  status: CareTaskStatus;
  /** Tăng mỗi lần việc đổi: lệnh ghi gửi kèm expected_version. */
  version: number;
  owner: CarePerson;
  /** Người hiện hành (đã nhận việc). */
  assignee: CarePerson | null;
  /** Người đang được mời nhận việc. */
  invited: CarePerson | null;
  handoff: CareHandoff | null;
  history: CareHistoryEvent[];
  my_role: CareRole;
  allowed_actions: CareAction[];
  timezone: string;
};

export type CareTaskListResponse = { items: CareTaskDto[] };
/** Người đủ điều kiện nhận việc: có quyền (grant) còn hiệu lực trên hồ sơ. */
export type CareCandidatesResponse = { items: CarePerson[] };

export type CreateCareTaskRequest = { title: string; note: string; due_at: string | null; invitee_id: string };
export type CareVersioned = { expected_version: number };
export type HandoffRequest = CareVersioned & { recipient_id: string; note: string };
export type ReassignRequest = CareVersioned & { invitee_id: string };

export type CareTaskDraft = { title: string; note: string; due: string; inviteeId: string };

/** Tùy chọn nhắc phối hợp (HM-SCR-48): tách riêng với nhắc thuốc. */
export type CareReminderPreference = { invite: boolean; due: boolean; handoff: boolean; quietFrom: string };
