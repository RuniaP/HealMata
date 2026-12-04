import { formatDateInZone, formatTimeInZone } from '../../../utils/dateTime';
import type { CareAction, CareTaskDto, CareTaskStatus } from '../types';

export const CARE_STATUS_LABEL: Record<CareTaskStatus, string> = {
  PENDING_ACCEPT: 'Chờ nhận',
  ACCEPTED: 'Đã nhận',
  NEEDS_REASSIGN: 'Cần phân công lại',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
};

/** Trạng thái cần chú ý (màu cảnh báo): chờ nhận, cần phân công lại. */
export const isAttention = (s: CareTaskStatus) => s === 'PENDING_ACCEPT' || s === 'NEEDS_REASSIGN';
export const isTerminal = (s: CareTaskStatus) => s === 'COMPLETED' || s === 'CANCELLED';

export const can = (t: Pick<CareTaskDto, 'allowed_actions'>, a: CareAction) => t.allowed_actions.includes(a);

export function taskSubtitle(t: CareTaskDto): string {
  switch (t.status) {
    case 'PENDING_ACCEPT':
      return `Đã mời ${t.invited?.name ?? ''} · Chưa nhận`;
    case 'NEEDS_REASSIGN':
      return 'Cần chọn lại người đủ quyền';
    case 'ACCEPTED':
      return `Người hiện hành: ${t.assignee?.name ?? ''}`;
    case 'COMPLETED':
      return 'Đã hoàn tất';
    default:
      return 'Đã hủy';
  }
}

export const formatDue = (iso: string | null, tz: string) => (iso ? `${formatDateInZone(iso, tz)} · ${formatTimeInZone(iso, tz)}` : '—');

/** Các dòng thông tin của một việc (chi tiết, lời mời, phân công lại, hoàn tất). */
export const taskInfoRows = (t: CareTaskDto): [string, string][] => [
  ['Người được chăm sóc', t.profile_name],
  ['Người hiện hành', t.status === 'NEEDS_REASSIGN' ? 'Chờ phân công lại' : (t.assignee?.name ?? 'Chưa có')],
  ['Người được mời', t.invited?.name ?? '—'],
  ['Thời hạn', formatDue(t.due_at, t.timezone)],
  ['Bàn giao', t.handoff ? `Chờ ${t.handoff.recipient.name} phản hồi` : 'Không có yêu cầu chờ'],
];

export const historyLine = (e: { at: string }, tz: string) => `${formatDateInZone(e.at, tz)} · Nguồn việc chăm sóc`;

export const DEFAULT_CARE_REMINDERS = { invite: true, due: true, handoff: true, quietFrom: '21:00' } as const;
