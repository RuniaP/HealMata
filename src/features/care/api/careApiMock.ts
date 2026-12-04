import { ApiError } from '../../../services/apiClient';
import { getActorId, getActorName } from '../../../utils/actorContext';
import { familyMock } from '../../family/api/mockDb';
import type { AccessGrantDto } from '../../family/types';
import type { CareAction, CarePerson, CareRole, CareTaskDto, CareVersioned, CreateCareTaskRequest, HandoffRequest, ReassignRequest } from '../types';
import { isTerminal } from '../utils/careMeta';
import type { CareApi } from './careApi';

// Máy chủ giả lập cho việc chăm sóc. Người thao tác là tài khoản đang đăng nhập ("@me"); người nhận việc của hồ sơ mình là
// người đang được chia sẻ (grant chiều đi); hồ sơ được chia sẻ cho mình (Dì Hoa) có thêm một người chăm sóc khác (Chị Lan).
const ME = '@me';
type Stored = Omit<CareTaskDto, 'my_role' | 'allowed_actions'>;
type Extra = { id: string; name: string; active: boolean };

const TZ = 'Asia/Ho_Chi_Minh';
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const nowIso = () => new Date().toISOString();

const seed = (): Stored[] => [
  {
    task_id: 'task_hoa_1',
    profile_id: 'pr_hoa',
    profile_name: 'Dì Hoa',
    title: 'Gọi hỏi thăm Dì Hoa',
    note: 'Hỏi thăm những việc Dì cần hỗ trợ hôm nay.',
    due_at: new Date(Date.now() + 86400000).toISOString(),
    status: 'PENDING_ACCEPT',
    version: 1,
    owner: { id: 'owner:pr_hoa', name: 'Dì Hoa' },
    assignee: null,
    invited: { id: ME, name: 'Bạn' },
    handoff: null,
    history: [{ at: nowIso(), text: 'Dì Hoa tạo việc và mời bạn' }],
    timezone: TZ,
  },
];

export const careMock = {
  tasks: seed(),
  seq: 1,
  byKey: new Map<string, CareTaskDto>(),
  /** Người chăm sóc khác của hồ sơ được chia sẻ cho mình (không có tài khoản đăng nhập trong bản giả lập). */
  extras: { pr_hoa: [{ id: 'grant:gr_lan_hoa', name: 'Chị Lan', active: true }] } as Record<string, Extra[]>,
  reset() {
    this.tasks = seed();
    this.seq = 1;
    this.byKey.clear();
    this.extras = { pr_hoa: [{ id: 'grant:gr_lan_hoa', name: 'Chị Lan', active: true }] };
  },
};

// ---- Người và quyền ----
const isMe = (id: string) => id === ME || id === getActorId();
const same = (a: { id: string } | null | undefined, b: { id: string } | null | undefined) => !!a && !!b && (a.id === b.id || (isMe(a.id) && isMe(b.id)));
const named = (p: CarePerson): CarePerson => (isMe(p.id) ? { id: ME, name: getActorName() } : p);

const myIncoming = (profileId: string) => familyMock.grants.filter((g) => g.direction === 'INCOMING' && g.profile_id === profileId);
const isShared = (profileId: string) => myIncoming(profileId).length > 0;
const profileName = (profileId: string) => familyMock.grants.find((g) => g.profile_id === profileId)?.profile_name ?? 'Hồ sơ của bạn';
const ownerOf = (profileId: string): CarePerson => (isShared(profileId) ? { id: `owner:${profileId}`, name: profileName(profileId) } : { id: ME, name: getActorName() });

/** Người này còn đủ điều kiện nhận việc trên hồ sơ không: grant còn hiệu lực. */
function eligible(id: string, profileId: string): boolean {
  if (isMe(id)) return myIncoming(profileId).some((g) => g.status === 'ACTIVE');
  if (id.startsWith('grant:')) {
    const g = familyMock.grants.find((x) => x.grant_id === id.slice(6) && x.profile_id === profileId);
    if (g) return g.status === 'ACTIVE';
    return (careMock.extras[profileId] ?? []).some((e) => e.id === id && e.active);
  }
  return false;
}

function candidates(profileId: string): CarePerson[] {
  if (isShared(profileId)) {
    const out: CarePerson[] = myIncoming(profileId).some((g) => g.status === 'ACTIVE') ? [{ id: ME, name: getActorName() }] : [];
    return [...out, ...(careMock.extras[profileId] ?? []).filter((e) => e.active).map((e) => ({ id: e.id, name: e.name }))];
  }
  return familyMock.grants.filter((g) => g.direction === 'OUTGOING' && g.profile_id === profileId && g.status === 'ACTIVE').map((g) => ({ id: `grant:${g.grant_id}`, name: g.counterpart_name }));
}

// ---- Quy tắc từng lệnh (theo prototype authorizeOperation) ----
type Op = 'accept' | 'decline' | 'complete' | 'cancel' | 'handoff' | 'acceptHandoff' | 'declineHandoff' | 'reassign';
const roleOk: Record<Op, (t: Stored, a: CarePerson) => boolean> = {
  accept: (t, a) => same(a, t.invited),
  decline: (t, a) => same(a, t.invited),
  complete: (t, a) => same(a, t.assignee),
  cancel: (t, a) => same(a, t.owner),
  handoff: (t, a) => same(a, t.assignee),
  acceptHandoff: (t, a) => !!t.handoff && same(a, t.handoff.recipient) && !same(a, t.assignee),
  declineHandoff: (t, a) => !!t.handoff && same(a, t.handoff.recipient),
  reassign: (t, a) => same(a, t.owner),
};
const stateOk: Record<Op, (t: Stored) => boolean> = {
  accept: (t) => t.status === 'PENDING_ACCEPT',
  decline: (t) => t.status === 'PENDING_ACCEPT',
  complete: (t) => t.status === 'ACCEPTED',
  cancel: (t) => !isTerminal(t.status),
  handoff: (t) => t.status === 'ACCEPTED' && !t.handoff,
  acceptHandoff: (t) => t.status === 'ACCEPTED' && !!t.handoff,
  declineHandoff: (t) => t.status === 'ACCEPTED' && !!t.handoff,
  reassign: (t) => t.status === 'NEEDS_REASSIGN',
};
/** Lệnh cần người thao tác còn đủ điều kiện (grant còn hiệu lực). */
const needsEligible: Record<Op, boolean> = { accept: true, decline: false, complete: false, cancel: false, handoff: true, acceptHandoff: true, declineHandoff: false, reassign: false };
const ACTION: Record<Op, CareAction> = { accept: 'ACCEPT', decline: 'DECLINE', complete: 'COMPLETE', cancel: 'CANCEL', handoff: 'REQUEST_HANDOFF', acceptHandoff: 'ACCEPT_HANDOFF', declineHandoff: 'DECLINE_HANDOFF', reassign: 'REASSIGN' };

// Thứ tự cố định để kết quả ổn định.
const ACTION_ORDER: CareAction[] = ['ACCEPT', 'DECLINE', 'COMPLETE', 'REQUEST_HANDOFF', 'ACCEPT_HANDOFF', 'DECLINE_HANDOFF', 'REASSIGN', 'CANCEL'];
const allowedFor = (t: Stored, a: CarePerson): CareAction[] =>
  (Object.keys(roleOk) as Op[])
    .filter((op) => roleOk[op](t, a) && (!needsEligible[op] || eligible(a.id, t.profile_id)) && stateOk[op](t))
    .map((op) => ACTION[op])
    .sort((x, y) => ACTION_ORDER.indexOf(x) - ACTION_ORDER.indexOf(y));

function roleOf(t: Stored, a: CarePerson): CareRole {
  if (same(a, t.owner)) return 'OWNER';
  if (same(a, t.assignee)) return 'ASSIGNEE';
  if (t.status === 'PENDING_ACCEPT' && same(a, t.invited)) return 'INVITEE'; // chỉ còn là người được mời khi việc đang chờ nhận
  if (t.handoff && same(a, t.handoff.recipient)) return 'HANDOFF_RECIPIENT';
  return 'VIEWER';
}

const mePerson = (): CarePerson => ({ id: ME, name: getActorName() });
function toDto(t: Stored, viewer: CarePerson = mePerson()): CareTaskDto {
  const c = clone(t);
  return {
    ...c,
    owner: named(c.owner),
    assignee: c.assignee && named(c.assignee),
    invited: c.invited && named(c.invited),
    handoff: c.handoff && { ...c.handoff, sender: named(c.handoff.sender), recipient: named(c.handoff.recipient) },
    my_role: roleOf(t, viewer),
    allowed_actions: allowedFor(t, viewer),
  };
}

const findTask = (profileId: string, taskId: string) => {
  const t = careMock.tasks.find((x) => x.task_id === taskId && x.profile_id === profileId);
  if (!t) throw new ApiError('RESOURCE_NOT_FOUND', 404);
  return t;
};
const log = (t: Stored, text: string) => {
  t.history.push({ at: nowIso(), text });
  t.version += 1;
};
const remembered = (key: string, fn: () => CareTaskDto): CareTaskDto => {
  const hit = careMock.byKey.get(key);
  if (hit) return clone(hit);
  const result = fn();
  careMock.byKey.set(key, clone(result));
  return result;
};
const nameOf = (p: CarePerson | null) => (p ? named(p).name : '');

/** Thực hiện một lệnh với tư cách một người (dùng cho người thao tác thật và để giả lập người khác khi thử). */
export function performAs(profileId: string, taskId: string, actor: CarePerson, op: Op, body: CareVersioned & Partial<HandoffRequest & ReassignRequest>, key: string): CareTaskDto {
  return remembered(key, () => {
    const t = findTask(profileId, taskId);
    if (!roleOk[op](t, actor)) throw new ApiError('ACCESS_DENIED', 403);
    if (needsEligible[op] && !eligible(actor.id, profileId)) throw new ApiError('ACCESS_DENIED', 403);
    if (t.version !== body.expected_version) throw new ApiError('VERSION_CONFLICT', 409);
    if (!stateOk[op](t)) throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
    switch (op) {
      case 'accept':
        t.assignee = t.invited;
        t.status = 'ACCEPTED';
        log(t, `${nameOf(t.assignee)} nhận việc`);
        break;
      case 'decline':
        t.status = 'NEEDS_REASSIGN';
        log(t, `${nameOf(t.invited)} từ chối nhận việc`);
        break;
      case 'complete':
        t.status = 'COMPLETED';
        t.handoff = null;
        log(t, `${nameOf(t.assignee)} hoàn tất việc`);
        break;
      case 'cancel':
        t.status = 'CANCELLED';
        t.handoff = null;
        log(t, `${nameOf(t.owner)} hủy việc`);
        break;
      case 'handoff': {
        const to = candidates(profileId).find((c) => c.id === body.recipient_id);
        if (!to || same(to, t.assignee) || !eligible(to.id, profileId)) throw new ApiError('ACCESS_DENIED', 403);
        t.handoff = { sender: t.assignee as CarePerson, recipient: to, note: (body.note ?? '').trim(), status: 'PENDING' };
        log(t, `${nameOf(t.assignee)} mời ${nameOf(to)} nhận bàn giao`);
        break;
      }
      case 'acceptHandoff': {
        const prev = t.assignee;
        t.assignee = t.handoff?.recipient ?? null;
        t.handoff = null;
        log(t, `${nameOf(t.assignee)} chấp nhận bàn giao từ ${nameOf(prev)}`);
        break;
      }
      case 'declineHandoff': {
        const recipient = t.handoff?.recipient ?? null;
        t.handoff = null;
        log(t, `${nameOf(recipient)} từ chối bàn giao; ${nameOf(t.assignee)} vẫn hiện hành`);
        break;
      }
      case 'reassign': {
        const to = candidates(profileId).find((c) => c.id === body.invitee_id);
        if (!to || !eligible(to.id, profileId)) throw new ApiError('ACCESS_DENIED', 403);
        t.assignee = null;
        t.invited = to;
        t.status = 'PENDING_ACCEPT';
        t.handoff = null;
        log(t, `${nameOf(t.owner)} phân công lại, mời ${nameOf(to)}`);
        break;
      }
    }
    return toDto(t, actor);
  });
}

// Quyền kết thúc (thu hồi hoặc rời): việc của người đó cần phân công lại, yêu cầu bàn giao chờ bị hủy.
familyMock.onGrantEnded = (g: AccessGrantDto) => {
  const pid = g.direction === 'OUTGOING' ? `grant:${g.grant_id}` : ME;
  for (const t of careMock.tasks) {
    if (t.profile_id !== g.profile_id || isTerminal(t.status)) continue;
    const wasAssignee = t.status === 'ACCEPTED' && !!t.assignee && same(t.assignee, { id: pid });
    const wasInvited = t.status === 'PENDING_ACCEPT' && !!t.invited && same(t.invited, { id: pid });
    const wasRecipient = !!t.handoff && same(t.handoff.recipient, { id: pid });
    if (!wasAssignee && !wasInvited && !wasRecipient) continue;
    if (wasRecipient) t.handoff = null;
    if (wasAssignee || wasInvited) {
      t.status = 'NEEDS_REASSIGN';
      t.handoff = null;
    }
    log(t, `Quyền của ${g.direction === 'OUTGOING' ? g.counterpart_name : 'bạn'} đã kết thúc${wasRecipient && !wasAssignee && !wasInvited ? '; yêu cầu bàn giao bị hủy' : '; cần phân công lại'}`);
  }
};

const nextId = () => `task_${Date.now().toString(36)}${careMock.seq++}`;

export const careApiMock: CareApi = {
  listTasks: async (profileId) => ({ items: careMock.tasks.filter((t) => t.profile_id === profileId).map((t) => toDto(t)) }),
  getTask: async (profileId, taskId) => toDto(findTask(profileId, taskId)),
  listCandidates: async (profileId) => ({ items: candidates(profileId) }),
  createTask: async (profileId, body: CreateCareTaskRequest, key) =>
    remembered(key, () => {
      if (isShared(profileId)) throw new ApiError('ACCESS_DENIED', 403); // chỉ chủ hồ sơ tạo việc
      const title = body.title.trim();
      if (!title || title.length > 100 || body.note.length > 500) throw new ApiError('VALIDATION_FAILED', 422, { fields: { title: 'INVALID' } });
      const invitee = candidates(profileId).find((c) => c.id === body.invitee_id);
      if (!invitee) throw new ApiError('ACCESS_DENIED', 403);
      const owner = ownerOf(profileId);
      const t: Stored = {
        task_id: nextId(), profile_id: profileId, profile_name: profileName(profileId), title, note: body.note.trim(), due_at: body.due_at, status: 'PENDING_ACCEPT', version: 1,
        owner, assignee: null, invited: invitee, handoff: null, history: [{ at: nowIso(), text: `${owner.name} tạo việc và mời ${invitee.name}` }], timezone: TZ,
      };
      careMock.tasks.unshift(t);
      return toDto(t);
    }),
  acceptTask: async (p, id, b, k) => performAs(p, id, mePerson(), 'accept', b, k),
  declineTask: async (p, id, b, k) => performAs(p, id, mePerson(), 'decline', b, k),
  completeTask: async (p, id, b, k) => performAs(p, id, mePerson(), 'complete', b, k),
  cancelTask: async (p, id, b, k) => performAs(p, id, mePerson(), 'cancel', b, k),
  requestHandoff: async (p, id, b, k) => performAs(p, id, mePerson(), 'handoff', b, k),
  acceptHandoff: async (p, id, b, k) => performAs(p, id, mePerson(), 'acceptHandoff', b, k),
  declineHandoff: async (p, id, b, k) => performAs(p, id, mePerson(), 'declineHandoff', b, k),
  reassignTask: async (p, id, b, k) => performAs(p, id, mePerson(), 'reassign', b, k),
};
