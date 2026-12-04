import type { AccessScopes, InvitationDto, InviteDraft, ScopeKey } from '../types';

export const SCOPE_ORDER: ScopeKey[] = ['schedule', 'medicine', 'health', 'write', 'edit'];
export const SCOPE_LABELS: Record<ScopeKey, string> = {
  schedule: 'Xem lịch thuốc',
  medicine: 'Xem ghi nhận thuốc',
  health: 'Xem dữ liệu sức khỏe',
  write: 'Cho phép nhập hộ',
  edit: 'Cho phép hiệu chỉnh',
};

export const emptyInviteDraft = (): InviteDraft => ({
  recipientName: '',
  recipientEmail: '',
  scopes: { schedule: true, medicine: true, health: true, write: false, edit: false },
});

/** Không còn quyền xem thuốc/sức khỏe thì quyền nhập hộ và hiệu chỉnh cũng không còn ý nghĩa (theo prototype). */
export function normalizeScopes(scopes: AccessScopes): AccessScopes {
  return !scopes.health && !scopes.medicine ? { ...scopes, write: false, edit: false } : scopes;
}

export const hasAnyDataScope = (s: AccessScopes) => s.schedule || s.medicine || s.health;

const SCOPE_ROW_LABELS: Record<ScopeKey, string> = { schedule: 'Lịch thuốc', medicine: 'Ghi nhận thuốc', health: 'Sức khỏe', write: 'Nhập hộ', edit: 'Hiệu chỉnh' };

/** Các dòng phạm vi của màn Quyền kết nối (prototype s17): nhóm dữ liệu "Được xem", quyền ghi "Được phép". */
export const scopeRows = (s: AccessScopes): [string, string][] =>
  SCOPE_ORDER.map((k) => [SCOPE_ROW_LABELS[k], k === 'write' || k === 'edit' ? (s[k] ? 'Được phép' : 'Không được phép') : s[k] ? 'Được xem' : 'Không được chia sẻ']);

export function dataScopeText(s: AccessScopes): string {
  const parts = [s.schedule && 'Lịch thuốc', s.medicine && 'Ghi nhận thuốc', s.health && 'Sức khỏe'].filter(Boolean) as string[];
  return parts.length ? parts.join(', ') : 'Chưa chọn';
}

/** Nhãn và sắc thái trạng thái lời mời theo góc nhìn của người đang xem. */
export function invitationStatus(i: Pick<InvitationDto, 'status' | 'direction' | 'counterpart_name'>): { label: string; tone: 'success' | 'warn'; hint: string } {
  if (i.status === 'ACCEPTED')
    return i.direction === 'OUTGOING'
      ? { label: 'Chờ bạn xác nhận', tone: 'warn', hint: `${i.counterpart_name} đã nhận lời, hãy xác nhận đúng người` }
      : { label: 'Chờ chủ hồ sơ xác nhận', tone: 'warn', hint: 'Bạn đã nhận lời, chờ chủ hồ sơ xác nhận' };
  if (i.status === 'PENDING')
    return i.direction === 'OUTGOING'
      ? { label: `Chờ ${i.counterpart_name} phản hồi`, tone: 'warn', hint: 'Chưa cấp quyền dữ liệu' }
      : { label: 'Lời mời mới', tone: 'warn', hint: 'Phản hồi bằng đúng tài khoản người nhận' };
  return { label: 'Đã đóng', tone: 'warn', hint: '' };
}
