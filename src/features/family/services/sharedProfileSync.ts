import { useAuthStore } from '../../auth/stores/authStore';
import type { AuthProfile } from '../../auth/types';
import type { AccessGrantDto } from '../types';
import { familyService } from './familyService';

const DEFAULT_TZ = 'Asia/Ho_Chi_Minh'; // grant chưa kèm múi giờ của hồ sơ; backend chốt thì lấy từ grant

/** Grant chiều đến (còn hiệu lực) → hồ sơ được chia sẻ cho bạn, kèm phạm vi quyền. */
export const grantToSharedProfile = (g: AccessGrantDto): AuthProfile => ({
  profileId: g.profile_id,
  displayName: g.profile_name,
  timezone: DEFAULT_TZ,
  access: { grantId: g.grant_id, ownerName: g.counterpart_name, scopes: { ...g.scopes }, active: true },
});

/**
 * Tải lại các grant chiều đến và cập nhật danh sách hồ sơ được chia sẻ trong store.
 * Gọi khi mở Chọn hồ sơ và Hôm nay của người thân, để thay đổi quyền (giảm, thu hồi) có hiệu lực ngay.
 */
export async function syncSharedProfiles(): Promise<AuthProfile[]> {
  const res = await familyService.api.listIncomingGrants();
  const list = res.items.filter((g) => g.direction === 'INCOMING' && g.status === 'ACTIVE').map(grantToSharedProfile);
  useAuthStore.getState().setSharedProfiles(list);
  return list;
}
