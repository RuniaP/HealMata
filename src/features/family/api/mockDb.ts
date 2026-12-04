import type { AccessGrantDto, AccessScopes, InvitationDto } from '../types';

// Cơ sở dữ liệu giả lập trong bộ nhớ cho Gia đình (mất khi khởi động lại app).
let counter = 1;
export const nextFamilyId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${(counter++).toString(36)}`;

const scopes = (over: Partial<AccessScopes> = {}): AccessScopes => ({ schedule: false, medicine: false, health: false, write: false, edit: false, ...over });
const now = () => new Date().toISOString();

export const familyMock = {
  grants: [
    // Hồ sơ của tôi đang chia sẻ cho Minh (chiều đi).
    { grant_id: 'gr_minh', profile_id: 'pr_test_mai', profile_name: 'Ngọc Mai', direction: 'OUTGOING', counterpart_name: 'Minh', relation: 'Con trai', scopes: scopes({ schedule: true, medicine: true, health: true }), status: 'ACTIVE', version: 1, activated_at: now() },
  ] as AccessGrantDto[],
  invitations: [
    // Lời mời nhận được từ Dì Hoa (chiều đến).
    { invitation_id: 'inv_hoa', profile_id: 'pr_hoa', profile_name: 'Dì Hoa', direction: 'INCOMING', counterpart_name: 'Dì Hoa', counterpart_email_masked: 'h***@example.com', scopes: scopes({ schedule: true, medicine: true, health: true, write: true }), status: 'PENDING', code: null, version: 1, created_at: now() },
  ] as InvitationDto[],
  /** Email đầy đủ của lời mời chiều đi (DTO chỉ có email che bớt), để kiểm tra trùng lời mời. */
  emails: {} as Record<string, string>,
  idempotent: new Map<string, unknown>(),
  /** Móc cho các phần khác của bản giả lập (ví dụ việc chăm sóc) khi một quyền kết thúc. */
  onGrantEnded: undefined as ((g: AccessGrantDto) => void) | undefined,
  /** Người nhận (mô phỏng) đã chấp nhận lời mời chiều đi, chờ chủ hồ sơ xác nhận. Chỉ dùng cho thử nghiệm. */
};

export { scopes as buildScopes };
