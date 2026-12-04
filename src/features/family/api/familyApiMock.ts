import { ApiError } from '../../../services/apiClient';
import type { AccessGrantDto, InvitationDto } from '../types';
import type { FamilyApi } from './familyApi';
import { buildScopes, familyMock, nextFamilyId } from './mockDb';

// API giả lập. Quy ước test: tên người nhận chứa "network"/"timeout" → lỗi mạng/quá thời gian, "conflict" → 409 VERSION_CONFLICT.
const wait = (ms = 300) => new Promise<void>((r) => setTimeout(r, ms));
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const remembered = <T>(key: string | undefined, make: () => T): T => {
  if (key && familyMock.idempotent.has(key)) return familyMock.idempotent.get(key) as T;
  const v = make();
  if (key) familyMock.idempotent.set(key, v);
  return v;
};
const failFor = (text: string) => {
  const t = text.toLowerCase();
  if (t.includes('network')) throw new ApiError('NETWORK_ERROR');
  if (t.includes('timeout')) throw new ApiError('TIMEOUT_ERROR');
  if (t.includes('conflict')) throw new ApiError('VERSION_CONFLICT', 409);
};
const inv = (id: string) => {
  const i = familyMock.invitations.find((x) => x.invitation_id === id);
  if (!i) throw new ApiError('RESOURCE_NOT_FOUND', 404);
  return i;
};
const grant = (id: string) => {
  const g = familyMock.grants.find((x) => x.grant_id === id);
  if (!g) throw new ApiError('RESOURCE_NOT_FOUND', 404);
  return g;
};
const PROFILE_NAMES: Record<string, string> = { pr_test_mai: 'Ngọc Mai', pr_test_lan: 'Mẹ · Bà Lan' };
const maskEmail = (e: string) => e.replace(/^(.)[^@]*(@.*)$/, '$1***$2');

export const familyApiMock: FamilyApi = {
  async listOutgoingGrants(profileId) {
    await wait();
    return { items: clone(familyMock.grants.filter((g) => g.direction === 'OUTGOING' && g.profile_id === profileId && g.status === 'ACTIVE')) };
  },
  async listIncomingGrants() {
    await wait(150);
    return { items: clone(familyMock.grants.filter((g) => g.direction === 'INCOMING' && g.status === 'ACTIVE')) };
  },
  async listOutgoingInvitations(profileId) {
    await wait(150);
    return { items: clone(familyMock.invitations.filter((i) => i.direction === 'OUTGOING' && i.profile_id === profileId && ['PENDING', 'ACCEPTED'].includes(i.status))) };
  },
  async listIncomingInvitations() {
    await wait(150);
    return { items: clone(familyMock.invitations.filter((i) => i.direction === 'INCOMING' && ['PENDING', 'ACCEPTED'].includes(i.status))) };
  },
  async getInvitation(id) {
    await wait(150);
    return clone(inv(id));
  },
  async getGrant(id) {
    await wait(150);
    return clone(grant(id));
  },

  async createInvitation(profileId, body, key) {
    await wait();
    failFor(body.recipient_name);
    return clone(
      remembered(key, () => {
        // Mỗi hồ sơ chỉ có một lời mời đang mở cho cùng một email.
        const email = body.recipient_email.trim().toLowerCase();
        const exists = familyMock.invitations.some(
          (i) => i.direction === 'OUTGOING' && i.profile_id === profileId && ['PENDING', 'ACCEPTED'].includes(i.status) && familyMock.emails[i.invitation_id] === email,
        );
        if (exists) throw new ApiError('INVITATION_ALREADY_EXISTS', 409);
        const dto: InvitationDto = {
          invitation_id: nextFamilyId('inv'),
          profile_id: profileId,
          profile_name: PROFILE_NAMES[profileId] ?? '',
          direction: 'OUTGOING',
          counterpart_name: body.recipient_name,
          counterpart_email_masked: maskEmail(body.recipient_email),
          scopes: body.scopes,
          status: 'PENDING',
          code: `HM-${nextFamilyId('c').slice(-6).toUpperCase()}`,
          version: 1,
          created_at: new Date().toISOString(),
        };
        familyMock.invitations.push(dto);
        familyMock.emails[dto.invitation_id] = email;
        return dto;
      }),
    );
  },
  async cancelInvitation(id, key) {
    await wait();
    return clone(remembered(key, () => {
      const i = inv(id);
      if (!['PENDING', 'ACCEPTED'].includes(i.status)) throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      i.status = 'CANCELLED'; i.version += 1;
      return i;
    }));
  },
  async acceptInvitation(id, key) {
    await wait();
    return clone(remembered(key, () => {
      const i = inv(id);
      if (i.direction !== 'INCOMING' || i.status !== 'PENDING') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      i.status = 'ACCEPTED'; i.version += 1; // chờ chủ hồ sơ xác nhận đúng người; dữ liệu CHƯA mở
      return i;
    }));
  },
  async declineInvitation(id, key) {
    await wait();
    return clone(remembered(key, () => {
      const i = inv(id);
      if (i.direction !== 'INCOMING' || !['PENDING', 'ACCEPTED'].includes(i.status)) throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      i.status = 'DECLINED'; i.version += 1;
      return i;
    }));
  },
  async confirmInvitation(id, key) {
    await wait();
    return clone(remembered(key, () => {
      const i = inv(id);
      if (i.direction !== 'OUTGOING' || i.status !== 'ACCEPTED') throw new ApiError('RESOURCE_STATE_CONFLICT', 409); // chưa nhận lời thì chưa kích hoạt
      i.status = 'COMPLETED'; i.version += 1;
      const g: AccessGrantDto = {
        grant_id: nextFamilyId('gr'), profile_id: i.profile_id, profile_name: i.profile_name, direction: 'OUTGOING', counterpart_name: i.counterpart_name,
        relation: null, scopes: { ...i.scopes }, status: 'ACTIVE', version: 1, activated_at: new Date().toISOString(),
      };
      familyMock.grants.push(g);
      return g;
    }));
  },
  async rejectInvitation(id, key) {
    await wait();
    return clone(remembered(key, () => {
      const i = inv(id);
      if (i.direction !== 'OUTGOING' || i.status !== 'ACCEPTED') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      i.status = 'REJECTED'; i.version += 1;
      return i;
    }));
  },

  async reduceGrant(id, body, key) {
    await wait();
    return clone(remembered(key, () => {
      const g = grant(id);
      if (g.version !== body.expected_version) throw new ApiError('VERSION_CONFLICT', 409);
      if (g.status !== 'ACTIVE') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      // Chỉ được bỏ quyền đang có; thêm quyền cần lời mời/đồng ý mới.
      for (const k of Object.keys(body.scopes) as (keyof typeof body.scopes)[]) if (body.scopes[k] && !g.scopes[k]) throw new ApiError('ACCESS_DENIED', 403);
      const next = { ...buildScopes(), ...body.scopes };
      if (!next.medicine && !next.health) { next.write = false; next.edit = false; }
      g.scopes = next;
      g.version += 1;
      return g;
    }));
  },
  async revokeGrant(id, body, key) {
    await wait();
    return clone(remembered(key, () => {
      const g = grant(id);
      if (g.version !== body.expected_version) throw new ApiError('VERSION_CONFLICT', 409);
      if (g.status !== 'ACTIVE') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      g.status = 'REVOKED'; g.version += 1;
      familyMock.onGrantEnded?.(g);
      return g;
    }));
  },
  async leaveGrant(id, body, key) {
    await wait();
    return clone(remembered(key, () => {
      const g = grant(id);
      if (g.direction !== 'INCOMING') throw new ApiError('ACCESS_DENIED', 403);
      if (g.version !== body.expected_version) throw new ApiError('VERSION_CONFLICT', 409);
      if (g.status !== 'ACTIVE') throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      g.status = 'REVOKED'; g.version += 1;
      familyMock.onGrantEnded?.(g);
      return g;
    }));
  },
};
