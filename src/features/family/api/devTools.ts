import { shouldMock } from '../../auth/utils/demoConfig';
import { familyMock } from './mockDb';

/**
 * Công cụ thử nghiệm cho bản giả lập: mô phỏng bên kia (người nhận chấp nhận lời mời, chủ hồ sơ xác nhận).
 * Chỉ khả dụng khi chạy dev và dùng API giả lập; khi nối backend thật thì bên kia thao tác trên máy của họ.
 */
export const canSimulateOtherSide = () => __DEV__ && shouldMock('family');

export function simulateRecipientAccepted(invitationId: string): void {
  const i = familyMock.invitations.find((x) => x.invitation_id === invitationId);
  if (i && i.direction === 'OUTGOING' && i.status === 'PENDING') {
    i.status = 'ACCEPTED';
    i.version += 1;
  }
}

export function simulateOwnerConfirmed(invitationId: string): void {
  const i = familyMock.invitations.find((x) => x.invitation_id === invitationId);
  if (i && i.direction === 'INCOMING' && i.status === 'ACCEPTED') {
    i.status = 'COMPLETED';
    i.version += 1;
    familyMock.grants.push({
      grant_id: `gr_in_${i.invitation_id}`, profile_id: i.profile_id, profile_name: i.profile_name, direction: 'INCOMING', counterpart_name: i.counterpart_name,
      relation: null, scopes: { ...i.scopes }, status: 'ACTIVE', version: 1, activated_at: new Date().toISOString(),
    });
  }
}
