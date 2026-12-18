import './setup';
import assert from 'node:assert/strict';
import { plusApiMock, plusMock } from '../src/features/plus/api/plusApiMock';
import { PLUS_STATUS_LABEL, addMonths, entitlementRows, formatDmy, formatVnd, hasOpenPlan, isEntitled, restoreMessage, validateReceipt } from '../src/features/plus/utils/plusMeta';
import { todayDateString } from '../src/utils/dateTime';

const out: string[] = [];
const test = async (n: string, f: () => Promise<void>) => {
  try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' → ' + (e as Error).message); }
};
const rejects = (p: Promise<unknown>, code: string) => assert.rejects(p, (e: any) => e.code === code, code);
let k = 0; const key = () => `plus-${++k}`;
const today = todayDateString();

(async () => {
  await test('tiện ích: giá, ngày, cộng tháng theo lịch, mã giao dịch', async () => {
    assert.equal(formatVnd(59000), '59.000 đ'); assert.equal(formatVnd(1234567), '1.234.567 đ'); assert.equal(formatDmy('2026-11-27'), '27/11/2026');
    assert.equal(addMonths('2026-11-27'), '2026-12-27'); assert.equal(addMonths('2026-12-15'), '2027-01-15'); assert.equal(addMonths('2026-01-31'), '2026-02-28'); assert.equal(addMonths('2028-01-31'), '2028-02-29'); assert.equal(addMonths('2026-03-31', 12), '2027-03-31');
    assert.equal(validateReceipt(''), 'Vui lòng nhập mã giao dịch cửa hàng'); assert.ok(validateReceipt('ab')); assert.ok(validateReceipt('STORE 001')); assert.equal(validateReceipt('STORE-DEMO-001'), null);
    assert.equal(PLUS_STATUS_LABEL.REFUNDED, 'Giao dịch đã hoàn / thu hồi');
    assert.match(restoreMessage('ACTIVE'), /Đã khôi phục/); assert.match(restoreMessage('INACTIVE'), /Không tìm thấy/); assert.match(restoreMessage('REFUNDED'), /hoàn hoặc thu hồi/);
  });

  await test('mua: chờ xác minh, kiểm tra thì đang hiệu lực 1 tháng, không mua thêm khi đã có gói, cùng khóa không mua hai lần', async () => {
    plusMock.reset();
    let e = await plusApiMock.getEntitlement(); assert.deepEqual([e.status, e.verified, e.transaction_ref], ['INACTIVE', false, null]); assert.deepEqual(entitlementRows(e), [['Tham chiếu', 'Chưa có'], ['Quyền lợi', 'Chưa được kích hoạt'], ['Gia hạn', 'Đã tắt']]);
    await rejects(plusApiMock.purchase({ store_receipt: ' ' }, key()), 'VALIDATION_FAILED');
    const a = await plusApiMock.purchase({ store_receipt: 'STORE-A1' }, 'buy-1'); const b = await plusApiMock.purchase({ store_receipt: 'STORE-A1' }, 'buy-1');
    assert.deepEqual([a.status, a.verified, a.transaction_ref], ['PENDING', false, 'STORE-A1']); assert.deepEqual(a, b);
    assert.equal(hasOpenPlan(a, today), true); assert.equal(isEntitled(a, today), false); // đang xác minh: chưa có quyền lợi
    await rejects(plusApiMock.purchase({ store_receipt: 'STORE-A2' }, key()), 'RESOURCE_STATE_CONFLICT'); // đã có gói chờ xác minh
    e = await plusApiMock.verify(); assert.deepEqual([e.status, e.verified, e.renew, e.expires_on], ['ACTIVE', true, true, addMonths(today, 1)]);
    assert.equal(isEntitled(e, today), true); assert.deepEqual(entitlementRows(e), [['Tham chiếu', 'STORE-A1'], ['Quyền lợi', `Được sử dụng đến ${formatDmy(addMonths(today, 1))}`], ['Gia hạn', 'Đang bật']]);
    assert.deepEqual((await plusApiMock.verify()).status, 'ACTIVE'); // kiểm tra lại không đổi gì
    await rejects(plusApiMock.purchase({ store_receipt: 'STORE-A3' }, key()), 'RESOURCE_STATE_CONFLICT'); // đang hiệu lực
  });

  await test('tắt gia hạn: vẫn dùng quyền lợi đến hết kỳ, không tạo hoàn tiền; cần gói đã xác minh', async () => {
    plusMock.reset();
    await rejects(plusApiMock.cancelRenewal(key()), 'RESOURCE_STATE_CONFLICT'); // chưa có gói
    await plusApiMock.purchase({ store_receipt: 'STORE-B1' }, key()); await rejects(plusApiMock.cancelRenewal(key()), 'RESOURCE_STATE_CONFLICT'); // chưa xác minh
    await plusApiMock.verify();
    const c = await plusApiMock.cancelRenewal('cancel-1'); const c2 = await plusApiMock.cancelRenewal('cancel-1');
    assert.deepEqual([c.status, c.renew, c.verified, c.expires_on], ['CANCELLED', false, true, addMonths(today, 1)]); assert.deepEqual(c, c2);
    assert.equal(isEntitled(c, today), true); assert.equal(PLUS_STATUS_LABEL[c.status], 'Đã hủy gia hạn'); assert.equal(entitlementRows(c)[2][1], 'Đã tắt');
    assert.equal(isEntitled({ ...c, expires_on: addDaysStr(today, -1) }, today), false); // quá kỳ thì hết quyền lợi
  });

  await test('khôi phục: tìm thấy thì có quyền lợi, không có giao dịch thì chưa có gói, đã hoàn thì không có quyền lợi', async () => {
    plusMock.reset();
    await rejects(plusApiMock.restore({ store_receipt: '' }, key()), 'VALIDATION_FAILED');
    let e = await plusApiMock.restore({ store_receipt: 'STORE-DEMO-001', simulated_store_result: 'missing' }, key()); assert.deepEqual([e.status, e.verified, e.transaction_ref], ['INACTIVE', false, null]); assert.match(restoreMessage(e.status), /Không tìm thấy/);
    e = await plusApiMock.restore({ store_receipt: 'STORE-DEMO-001', simulated_store_result: 'revoked' }, key()); assert.deepEqual([e.status, e.verified, e.transaction_ref], ['REFUNDED', false, 'STORE-DEMO-001']); assert.equal(isEntitled(e, today), false);
    e = await plusApiMock.restore({ store_receipt: 'STORE-DEMO-001' }, 'rs-1'); assert.deepEqual([e.status, e.verified, e.renew, e.expires_on], ['ACTIVE', true, true, addMonths(today, 1)]);
    assert.deepEqual(await plusApiMock.restore({ store_receipt: 'STORE-DEMO-001' }, 'rs-1'), e); // cùng khóa: cùng kết quả
    assert.equal(hasOpenPlan(e, today), true);
  });
  console.log(out.join('\n'));
})();
function addDaysStr(d: string, n: number) { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
