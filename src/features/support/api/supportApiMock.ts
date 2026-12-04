import { ApiError } from '../../../services/apiClient';
import type { CaseCategory, CaseDto } from '../types';
import type { SupportApi } from './supportApi';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
export const CATEGORIES: CaseCategory[] = ['TECHNICAL', 'PAYMENT', 'CLINICAL', 'PRIVACY'];
export const MAX_TEXT = 2000;

export const supportMock = {
  cases: [] as CaseDto[],
  seq: 1,
  byKey: new Map<string, unknown>(),
  now: () => Date.now(),
  reset() {
    this.cases = [];
    this.seq = 1;
    this.byKey.clear();
    this.now = () => Date.now();
  },
};

const iso = () => new Date(supportMock.now()).toISOString();

const remembered = <T,>(key: string, fn: () => T): T => {
  if (supportMock.byKey.has(key)) return clone(supportMock.byKey.get(key) as T);
  const r = fn();
  supportMock.byKey.set(key, clone(r));
  return r;
};

export const findCase = (id: string): CaseDto => {
  const c = supportMock.cases.find((x) => x.case_id === id);
  if (!c) throw new ApiError('RESOURCE_NOT_FOUND', 404);
  return c;
};

const validText = (s: string) => s.trim().length > 0 && s.length <= MAX_TEXT;

export const supportApiMock: SupportApi = {
  // Mới nhất trước.
  listCases: async () => ({ items: clone([...supportMock.cases].reverse()) }),
  getCase: async (id) => clone(findCase(id)),
  // Tiếp nhận chưa là kết luận: ca mới ở trạng thái RECEIVED, chưa có quyết định, chưa thay đổi tiền hay tài liệu.
  createCase: async (body, key) =>
    remembered(key, () => {
      const ok = CATEGORIES.includes(body.category) && validText(body.description) && body.reference.length <= 64 && (body.attachment_name ?? '').length <= 128 && body.confirmed === true;
      if (!ok) throw new ApiError('VALIDATION_FAILED', 422);
      const at = iso();
      const c: CaseDto = {
        case_id: `CASE-${String(supportMock.seq++).padStart(4, '0')}`, category: body.category, reference: body.reference.trim(), description: body.description.trim(),
        attachment_name: body.attachment_name?.trim() || null, status: 'RECEIVED', version: 1, measure: 'NONE', decision: null, appeal: null,
        history: [{ at, text: 'Đã tiếp nhận phản ánh' }], created_at: at, updated_at: at,
      };
      supportMock.cases.push(c);
      return clone(c);
    }),
  // Bổ sung thông tin không đổi trạng thái hay phiên bản.
  supplement: async (id, body, key) =>
    remembered(key, () => {
      const c = findCase(id);
      if (!validText(body.text)) throw new ApiError('VALIDATION_FAILED', 422);
      const at = iso();
      c.history.push({ at, text: `Bổ sung: ${body.text.trim()}` });
      c.updated_at = at;
      return clone(c);
    }),
  // Chỉ kháng nghị khi đã có quyết định, và đúng phiên bản quyết định người dùng đã đọc.
  appeal: async (id, body, key) =>
    remembered(key, () => {
      const c = findCase(id);
      if (c.status !== 'DECIDED' || !c.decision) throw new ApiError('RESOURCE_STATE_CONFLICT', 409);
      if (body.decision_version !== c.version) throw new ApiError('VERSION_CONFLICT', 409);
      if (!validText(body.reason)) throw new ApiError('VALIDATION_FAILED', 422);
      const at = iso();
      c.appeal = { reason: body.reason.trim(), decision_version: c.version, created_at: at };
      c.status = 'APPEALED';
      c.history.push({ at, text: `Đã nhận kháng nghị cho quyết định v${c.version}` });
      c.updated_at = at;
      return clone(c);
    }),
};
