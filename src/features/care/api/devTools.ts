import { shouldMock } from '../../auth/utils/demoConfig';
import { performAs, careMock } from './careApiMock';
import type { CarePerson } from '../types';

/** Chỉ thử nghiệm: chạy bản giả lập (mock) và đang dev. */
export const canSimulateCareOtherSide = () => __DEV__ && shouldMock('care');

let n = 0;
const key = () => `sim-care-${Date.now().toString(36)}-${n++}`;
const task = (pid: string, id: string) => careMock.tasks.find((t) => t.task_id === id && t.profile_id === pid);

/** Giả lập người khác trong việc: người được mời nhận hoặc từ chối, người hiện hành hoàn tất, người nhận bàn giao chấp nhận hoặc từ chối. */
export const simulateCare = {
  inviteeAccepts: (pid: string, id: string) => run(pid, id, (t) => t.invited, 'accept'),
  inviteeDeclines: (pid: string, id: string) => run(pid, id, (t) => t.invited, 'decline'),
  assigneeCompletes: (pid: string, id: string) => run(pid, id, (t) => t.assignee, 'complete'),
  recipientAcceptsHandoff: (pid: string, id: string) => run(pid, id, (t) => t.handoff?.recipient ?? null, 'acceptHandoff'),
  recipientDeclinesHandoff: (pid: string, id: string) => run(pid, id, (t) => t.handoff?.recipient ?? null, 'declineHandoff'),
};

function run(pid: string, id: string, who: (t: NonNullable<ReturnType<typeof task>>) => CarePerson | null, op: Parameters<typeof performAs>[3]) {
  const t = task(pid, id);
  const actor = t ? who(t) : null;
  if (!t || !actor) return;
  performAs(pid, id, actor, op, { expected_version: t.version }, key());
}
