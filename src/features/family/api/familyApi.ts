import { apiClient, createIdempotencyKey, type RequestOptions } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import type {
  AccessGrantDto,
  CreateInvitationRequest,
  GrantListResponse,
  InvitationDto,
  InvitationListResponse,
  ReduceGrantRequest,
  VersionedRequest,
} from '../types';

export type FamilyApi = {
  listOutgoingGrants: (profileId: string) => Promise<GrantListResponse>;
  listIncomingGrants: () => Promise<GrantListResponse>;
  listOutgoingInvitations: (profileId: string) => Promise<InvitationListResponse>;
  listIncomingInvitations: () => Promise<InvitationListResponse>;
  getInvitation: (invitationId: string) => Promise<InvitationDto>;
  getGrant: (grantId: string) => Promise<AccessGrantDto>;
  createInvitation: (profileId: string, body: CreateInvitationRequest, key?: string) => Promise<InvitationDto>;
  cancelInvitation: (invitationId: string, key?: string) => Promise<InvitationDto>;
  acceptInvitation: (invitationId: string, key?: string) => Promise<InvitationDto>;
  declineInvitation: (invitationId: string, key?: string) => Promise<InvitationDto>;
  /** Chủ hồ sơ xác nhận đúng người nhận → kích hoạt grant. */
  confirmInvitation: (invitationId: string, key?: string) => Promise<AccessGrantDto>;
  rejectInvitation: (invitationId: string, key?: string) => Promise<InvitationDto>;
  reduceGrant: (grantId: string, body: ReduceGrantRequest, key?: string) => Promise<AccessGrantDto>;
  revokeGrant: (grantId: string, body: VersionedRequest, key?: string) => Promise<AccessGrantDto>;
  leaveGrant: (grantId: string, body: VersionedRequest, key?: string) => Promise<AccessGrantDto>;
};

const session = async (extra: RequestOptions = {}): Promise<RequestOptions> => ({
  requiresAuth: true,
  accessToken: await tokenStorageService.getAccessToken(),
  ...extra,
});
const write = (key?: string) => session({ idempotencyKey: key ?? createIdempotencyKey() });
const p = (id: string) => encodeURIComponent(id);

// ĐƯỜNG DẪN LÀ GIẢ ĐỊNH: handoff chưa có hợp đồng API cho Flow 05–07. Cần đối chiếu khi backend chốt.
export const familyApi: FamilyApi = {
  listOutgoingGrants: async (pid) => apiClient.get(`/profiles/${p(pid)}/access-grants`, await session()),
  listIncomingGrants: async () => apiClient.get('/access-grants/received', await session()),
  listOutgoingInvitations: async (pid) => apiClient.get(`/profiles/${p(pid)}/invitations`, await session()),
  listIncomingInvitations: async () => apiClient.get('/invitations/received', await session()),
  getInvitation: async (id) => apiClient.get(`/invitations/${p(id)}`, await session()),
  getGrant: async (id) => apiClient.get(`/access-grants/${p(id)}`, await session()),
  createInvitation: async (pid, body, key) => apiClient.post(`/profiles/${p(pid)}/invitations`, body, await write(key)),
  cancelInvitation: async (id, key) => apiClient.delete(`/invitations/${p(id)}`, await write(key)),
  acceptInvitation: async (id, key) => apiClient.post(`/invitations/${p(id)}/accept`, undefined, await write(key)),
  declineInvitation: async (id, key) => apiClient.post(`/invitations/${p(id)}/decline`, undefined, await write(key)),
  confirmInvitation: async (id, key) => apiClient.post(`/invitations/${p(id)}/confirm`, undefined, await write(key)),
  rejectInvitation: async (id, key) => apiClient.post(`/invitations/${p(id)}/reject`, undefined, await write(key)),
  reduceGrant: async (id, body, key) => apiClient.patch(`/access-grants/${p(id)}`, body, await write(key)),
  revokeGrant: async (id, body, key) => apiClient.post(`/access-grants/${p(id)}/revoke`, body, await write(key)),
  leaveGrant: async (id, body, key) => apiClient.post(`/access-grants/${p(id)}/leave`, body, await write(key)),
};
