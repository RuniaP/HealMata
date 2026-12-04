import './setup';
import assert from 'node:assert/strict';
import { supportApiMock, supportMock } from '../src/features/support/api/supportApiMock';
import { canSimulateStaff, simulateDecide, simulateRoute } from '../src/features/support/api/devTools';
import {
  ATTACHMENT_NOTE, CATEGORY_LABEL, CATEGORY_OPTIONS, DECISION_NOTE, MEASURE_LABEL, RECEIPT_NOTE, STATUS_LABEL, appealRows, canAppeal, caseSubtitle, caseSummaryRows, caseTitle, eventLine, matchCase, reviewRows,
  validateCaseForm, validateFreeText, type CaseForm,
} from '../src/features/support/utils/supportMeta';
import { toSupportErrorMessage } from '../src/features/support/utils/supportErrors';
import { ApiError } from '../src/services/apiClient';
import type { CreateCaseRequest } from '../src/features/support/types';

// Flow 17: phản ánh, hỗ trợ và kháng nghị (chạy trên mock).
const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => {
  try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); }
};
const rejects = (p: Promise<unknown>, code: string) => assert.rejects(p, (e: any) => e.code === code, code);
let k = 0; const key = () => `sp-${++k}`;
const T0 = new Date('2026-11-20T01:00:00Z').getTime(); // 08:00 giờ VN
const setup = () => { supportMock.reset(); supportMock.now = () => T0; };
const body = (o: Partial<CreateCaseRequest> = {}): CreateCaseRequest => ({ category: 'TECHNICAL', reference: 'HM-2810-042', description: 'Phiên tư vấn bị gián đoạn, tôi muốn kiểm tra lại kết quả dịch vụ.', attachment_name: null, confirmed: true, ...o });
const form = (o: Partial<CaseForm> = {}): CaseForm => ({ category: 'TECHNICAL', reference: '', description: 'Mô tả', attachment: '', consent: true, ...o });

(async () => {
  await test('gửi phản ánh: tiếp nhận chưa là kết luận (RECEIVED, v1, chưa quyết định, chưa biện pháp); cùng khóa không tạo hai ca; danh sách mới nhất trước', async () => {
    setup();
    const a = await supportApiMock.createCase(body({ reference: '  HM-1  ', attachment_name: ' anh.png ' }), 'cr-1'); const a2 = await supportApiMock.createCase(body({ reference: '  HM-1  ', attachment_name: ' anh.png ' }), 'cr-1');
    assert.deepEqual([a.case_id, a.status, a.version, a.measure, a.decision, a.appeal, a.reference, a.attachment_name], ['CASE-0001', 'RECEIVED', 1, 'NONE', null, null, 'HM-1', 'anh.png']);
    assert.deepEqual(a.history, [{ at: '2026-11-20T01:00:00.000Z', text: 'Đã tiếp nhận phản ánh' }]); assert.deepEqual(a, a2);
    assert.equal((await supportApiMock.listCases()).items.length, 1); // gửi lại cùng khóa: vẫn một ca
    const b = await supportApiMock.createCase(body({ category: 'PAYMENT', reference: '', attachment_name: null }), key());
    assert.deepEqual([b.case_id, b.reference, b.attachment_name], ['CASE-0002', '', null]);
    assert.deepEqual((await supportApiMock.listCases()).items.map((c) => c.case_id), ['CASE-0002', 'CASE-0001']);
    assert.equal((await supportApiMock.getCase('CASE-0001')).case_id, 'CASE-0001');
    await rejects(supportApiMock.getCase('CASE-9999'), 'RESOURCE_NOT_FOUND');
  });

  await test('gửi phản ánh bị từ chối: thiếu xác nhận, mô tả rỗng hoặc quá dài, nhóm lạ, tham chiếu hoặc tên tệp quá dài; không tạo ca', async () => {
    setup();
    await rejects(supportApiMock.createCase(body({ confirmed: false }), key()), 'VALIDATION_FAILED');
    await rejects(supportApiMock.createCase(body({ description: '   ' }), key()), 'VALIDATION_FAILED');
    await rejects(supportApiMock.createCase(body({ description: 'a'.repeat(2001) }), key()), 'VALIDATION_FAILED');
    await rejects(supportApiMock.createCase(body({ category: 'OTHER' as any }), key()), 'VALIDATION_FAILED');
    await rejects(supportApiMock.createCase(body({ reference: 'x'.repeat(65) }), key()), 'VALIDATION_FAILED');
    await rejects(supportApiMock.createCase(body({ attachment_name: 'x'.repeat(129) }), key()), 'VALIDATION_FAILED');
    assert.equal((await supportApiMock.listCases()).items.length, 0);
    assert.equal((await supportApiMock.createCase(body({ description: 'a'.repeat(2000), reference: 'x'.repeat(64), attachment_name: 'x'.repeat(128) }), key())).status, 'RECEIVED'); // đúng giới hạn thì nhận
  });

  await test('bổ sung: thêm vào dòng thời gian, không đổi trạng thái hay phiên bản; cùng khóa không thêm hai lần; rỗng và ca không có bị từ chối', async () => {
    setup(); const c = await supportApiMock.createCase(body(), key());
    bookingLater(60000);
    const s = await supportApiMock.supplement(c.case_id, { text: '  Có ảnh chụp màn hình.  ' }, 'su-1'); const s2 = await supportApiMock.supplement(c.case_id, { text: '  Có ảnh chụp màn hình.  ' }, 'su-1');
    assert.deepEqual(s.history.map((e) => e.text), ['Đã tiếp nhận phản ánh', 'Bổ sung: Có ảnh chụp màn hình.']); assert.deepEqual(s, s2);
    assert.deepEqual([s.status, s.version, s.updated_at], ['RECEIVED', 1, '2026-11-20T01:01:00.000Z']);
    await rejects(supportApiMock.supplement(c.case_id, { text: ' ' }, key()), 'VALIDATION_FAILED');
    await rejects(supportApiMock.supplement(c.case_id, { text: 'a'.repeat(2001) }, key()), 'VALIDATION_FAILED');
    await rejects(supportApiMock.supplement('CASE-9999', { text: 'x' }, key()), 'RESOURCE_NOT_FOUND');
    assert.equal((await supportApiMock.getCase(c.case_id)).history.length, 2);
  });

  await test('kháng nghị: chỉ sau khi có quyết định, đúng phiên bản quyết định đã đọc, mỗi quyết định một lần; quyết định mới mở lại quyền kháng nghị', async () => {
    setup(); const c = await supportApiMock.createCase(body(), key()); const id = c.case_id;
    await rejects(supportApiMock.appeal(id, { reason: 'Xin xem lại', decision_version: 1 }, key()), 'RESOURCE_STATE_CONFLICT'); // chưa có quyết định
    simulateRoute(id); assert.equal((await supportApiMock.getCase(id)).status, 'IN_REVIEW'); assert.match((await supportApiMock.getCase(id)).history[1].text, /Đã phân tuyến đến Hỗ trợ kỹ thuật/);
    await rejects(supportApiMock.appeal(id, { reason: 'Xin xem lại', decision_version: 1 }, key()), 'RESOURCE_STATE_CONFLICT'); // đang xem xét: vẫn chưa kháng nghị được
    simulateDecide(id, 'REFUND_REVIEW');
    const d = await supportApiMock.getCase(id);
    assert.deepEqual([d.status, d.version, d.measure, d.decision], ['DECIDED', 2, 'REFUND_REVIEW', 'Đã kiểm tra bằng chứng của ca và thông tin kết quả phiên.']);
    assert.match(d.history[2].text, /^Công bố quyết định v2: /);
    await rejects(supportApiMock.appeal(id, { reason: 'Xin xem lại', decision_version: 1 }, key()), 'VERSION_CONFLICT'); // đọc quyết định cũ
    await rejects(supportApiMock.appeal(id, { reason: '  ', decision_version: 2 }, key()), 'VALIDATION_FAILED');
    assert.equal((await supportApiMock.getCase(id)).status, 'DECIDED'); // lỗi thì ca giữ nguyên
    const a = await supportApiMock.appeal(id, { reason: '  Tôi có thông tin mới.  ', decision_version: 2 }, 'ap-1'); const a2 = await supportApiMock.appeal(id, { reason: '  Tôi có thông tin mới.  ', decision_version: 2 }, 'ap-1');
    assert.deepEqual([a.status, a.appeal?.reason, a.appeal?.decision_version, a.version], ['APPEALED', 'Tôi có thông tin mới.', 2, 2]); assert.equal(a.history[3].text, 'Đã nhận kháng nghị cho quyết định v2'); assert.deepEqual(a, a2);
    await rejects(supportApiMock.appeal(id, { reason: 'Lần hai', decision_version: 2 }, key()), 'RESOURCE_STATE_CONFLICT'); // một quyết định kháng nghị một lần
    simulateDecide(id, 'EXPLAIN', 'Đã xem lại kháng nghị.'); // quyết định mới sau kháng nghị
    const e = await supportApiMock.getCase(id); assert.deepEqual([e.status, e.version, e.decision, e.measure], ['DECIDED', 3, 'Đã xem lại kháng nghị.', 'EXPLAIN']);
    assert.equal((await supportApiMock.appeal(id, { reason: 'Vẫn chưa thỏa đáng', decision_version: 3 }, key())).status, 'APPEALED');
    await rejects(supportApiMock.appeal('CASE-9999', { reason: 'x', decision_version: 1 }, key()), 'RESOURCE_NOT_FOUND');
  });

  await test('công cụ giả lập nhân viên: chỉ phân tuyến từ RECEIVED, không công bố đè quyết định, đủ bốn biện pháp', async () => {
    setup(); assert.equal(canSimulateStaff(), true);
    const c = await supportApiMock.createCase(body({ category: 'PAYMENT' }), key()); simulateRoute(c.case_id); simulateRoute(c.case_id);
    assert.deepEqual((await supportApiMock.getCase(c.case_id)).history.map((e) => e.text), ['Đã tiếp nhận phản ánh', 'Đã phân tuyến đến Finance']); // phân tuyến một lần
    simulateDecide(c.case_id, 'HOLD'); simulateDecide(c.case_id, 'EXPLAIN'); // quyết định thứ hai bị bỏ qua khi đã có quyết định
    const d = await supportApiMock.getCase(c.case_id); assert.deepEqual([d.version, d.measure], [2, 'HOLD']);
    for (const [i, m] of (['EXPLAIN', 'REFUND_REVIEW', 'AMEND_REVIEW', 'HOLD'] as const).entries()) { const x = await supportApiMock.createCase(body({ description: 'ca ' + i }), key()); simulateDecide(x.case_id, m); assert.equal((await supportApiMock.getCase(x.case_id)).measure, m); }
    assert.deepEqual(Object.values(MEASURE_LABEL), ['Chưa có quyết định', 'Đã cung cấp kết quả', 'Đang chờ Finance xử lý yêu cầu hoàn', 'Đang chờ bác sĩ review hiệu chỉnh', 'Đã đặt hold chờ kiểm tra']);
  });

  await test('biểu mẫu, nhãn, dòng tóm tắt, tìm kiếm và thông báo lỗi', async () => {
    assert.equal(validateCaseForm(form()), null); // mã tham chiếu và tên tệp là tùy chọn
    assert.equal(validateCaseForm(form({ description: '  ' }))!.description, 'Vui lòng mô tả sự việc');
    assert.match(validateCaseForm(form({ description: 'a'.repeat(2001) }))!.description!, /tối đa 2000/);
    assert.match(validateCaseForm(form({ reference: 'x'.repeat(65) }))!.reference!, /tối đa 64/); assert.match(validateCaseForm(form({ attachment: 'x'.repeat(129) }))!.attachment!, /tối đa 128/);
    assert.equal(validateCaseForm(form({ consent: false }))!.consent, 'Hãy xác nhận đã xem lại nội dung.');
    assert.equal(validateFreeText(' ', 'Trống'), 'Trống'); assert.equal(validateFreeText('ok', 'Trống'), null); assert.match(validateFreeText('a'.repeat(2001), 'Trống')!, /2000/);
    assert.deepEqual(reviewRows(form({ category: 'PAYMENT', reference: ' HM-1 ', attachment: ' a.pdf ' })), [['Nhóm', 'Thanh toán / hoàn tiền'], ['Tham chiếu', 'HM-1'], ['Minh chứng', 'a.pdf']]);
    assert.deepEqual(reviewRows(form()), [['Nhóm', 'Kết nối / kỹ thuật'], ['Tham chiếu', 'Không có'], ['Minh chứng', 'Không có tệp']]);
    assert.deepEqual(CATEGORY_OPTIONS.map((o) => o.label), ['Kết nối / kỹ thuật', 'Thanh toán / hoàn tiền', 'Nội dung chuyên môn', 'Riêng tư / dữ liệu']); assert.equal(CATEGORY_LABEL.PRIVACY, 'Riêng tư / dữ liệu');
    assert.deepEqual(Object.values(STATUS_LABEL), ['Đã tiếp nhận', 'Đang xem xét', 'Có quyết định', 'Đang review kháng nghị']);
    setup(); const c = await supportApiMock.createCase(body(), key());
    assert.deepEqual(caseSummaryRows(c), [['Nhóm', 'Kết nối / kỹ thuật'], ['Phiên bản', '1'], ['Biện pháp', 'Chưa có quyết định']]);
    assert.deepEqual(appealRows(c), [['Mã ca', 'CASE-0001'], ['Phiên bản quyết định', '1'], ['Kết quả', 'Chưa có quyết định']]);
    assert.equal(canAppeal(c), false); simulateDecide(c.case_id, 'EXPLAIN'); const d = await supportApiMock.getCase(c.case_id); assert.equal(canAppeal(d), true);
    assert.equal(canAppeal({ ...d, status: 'APPEALED' }), false);
    assert.equal(caseTitle(c), 'CASE-0001 · HM-2810-042'); assert.equal(caseTitle({ ...c, reference: '' }), 'CASE-0001 · Không có tham chiếu'); assert.equal(caseSubtitle(c), 'Đã tiếp nhận · Kết nối / kỹ thuật');
    assert.equal(eventLine(c.history[0]), '20/11/2026 · 08:00 · Đã tiếp nhận phản ánh');
    assert.equal(matchCase(c, ''), true); assert.equal(matchCase(c, 'hm-2810'), true); assert.equal(matchCase(c, 'case-0001'), true); assert.equal(matchCase(c, 'gián đoạn'), true); assert.equal(matchCase(c, 'khong co'), false);
    assert.match(RECEIPT_NOTE, /chưa phải kết luận/); assert.match(DECISION_NOTE, /chưa chứng minh hoàn tiền/); assert.match(ATTACHMENT_NOTE, /chưa tải tệp lên/);
    assert.match(toSupportErrorMessage(new ApiError('VERSION_CONFLICT', 409)), /Quyết định vừa được cập nhật/); assert.match(toSupportErrorMessage(new ApiError('RESOURCE_STATE_CONFLICT', 409)), /sau khi có quyết định/);
    assert.match(toSupportErrorMessage(new ApiError('VALIDATION_FAILED', 422)), /chưa hợp lệ/); assert.match(toSupportErrorMessage(new ApiError('RESOURCE_NOT_FOUND', 404)), /Không tìm thấy/);
    assert.match(toSupportErrorMessage(new ApiError('NETWORK_ERROR'), true), /Chưa rõ/);
  });
  console.log(out.join('\n'));
})();
function bookingLater(ms: number) { supportMock.now = () => T0 + ms; }
