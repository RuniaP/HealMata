import { shouldMock } from '../../auth/utils/demoConfig';
import { familyApi, familyApiMock } from '../api';
import type { FamilyOverview } from '../types';

const api = shouldMock('family') ? familyApiMock : familyApi;

export const familyService = {
  api,

  /** Tổng quan cho tab Gia đình: chiều đi (hồ sơ đang xem) và chiều đến (của tài khoản). Quyền A → B độc lập với B → A. */
  async getOverview(profileId: string): Promise<FamilyOverview> {
    const [og, ig, oi, ii] = await Promise.all([
      api.listOutgoingGrants(profileId),
      api.listIncomingGrants(),
      api.listOutgoingInvitations(profileId),
      api.listIncomingInvitations(),
    ]);
    return { outgoingGrants: og.items, incomingGrants: ig.items, outgoingInvitations: oi.items, incomingInvitations: ii.items };
  },
};
