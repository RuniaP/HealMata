import { shouldMock } from '../../auth/utils/demoConfig';
import type { CaseCategory, CaseMeasure } from '../types';
import { findCase, supportMock } from './supportApiMock';

/** Công cụ thử cho bản mock: giả lập nhân viên hỗ trợ phân tuyến và công bố quyết định (app người dùng không làm được). */
export const canSimulateStaff = () => __DEV__ && shouldMock('support');

const TEAM: Record<CaseCategory, string> = { TECHNICAL: 'Hỗ trợ kỹ thuật', PAYMENT: 'Finance', CLINICAL: 'Review chuyên môn', PRIVACY: 'Privacy' };
const at = () => new Date(supportMock.now()).toISOString();

export function simulateRoute(caseId: string): void {
  const c = findCase(caseId);
  if (c.status !== 'RECEIVED') return;
  c.status = 'IN_REVIEW';
  c.history.push({ at: at(), text: `Đã phân tuyến đến ${TEAM[c.category]}` });
  c.updated_at = at();
}

export const DEFAULT_DECISION = 'Đã kiểm tra bằng chứng của ca và thông tin kết quả phiên.';

/** Công bố quyết định (tăng phiên bản). Biện pháp chỉ là yêu cầu tới nhóm có thẩm quyền, không phải hoàn tiền hay hiệu chỉnh đã xong. */
export function simulateDecide(caseId: string, measure: Exclude<CaseMeasure, 'NONE'>, decision = DEFAULT_DECISION): void {
  const c = findCase(caseId);
  if (c.status === 'DECIDED') return;
  c.version += 1;
  c.status = 'DECIDED';
  c.measure = measure;
  c.decision = decision;
  c.history.push({ at: at(), text: `Công bố quyết định v${c.version}: ${decision}` });
  c.updated_at = at();
}
