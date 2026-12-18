import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fieldScrollOffset, keyboardOverlap } from '../src/utils/keyboardLayout';

const viewport = { top: 80, bottom: 390 };
const gap = 16;

test('Android tràn viền chỉ bù phần bị che sau khi trừ thanh điều hướng', () => {
  assert.equal(keyboardOverlap({ top: 80, bottom: 620 }, 390), 230);
  assert.equal(keyboardOverlap({ top: 80, bottom: 560 }, 390), 170);
});

test('Android đã thu nhỏ cửa sổ hoặc bàn phím đã đóng', () => {
  assert.equal(keyboardOverlap(viewport, 390), 0);
  assert.equal(keyboardOverlap(viewport, 640), 0);
});

test('ô mật khẩu bị che một phần khi mở bàn phím', () => {
  const password = { top: 377, bottom: 425 };
  const y = fieldScrollOffset(0, viewport, password, gap);
  assert.equal(y, 51);
  assert.equal(password.bottom - y, viewport.bottom - gap);
});

test('chuyển ô khi bàn phím đang mở và quay về ô lỗi ở phía trên', () => {
  assert.equal(fieldScrollOffset(100, viewport, { top: 382, bottom: 430 }, gap), 156);
  assert.equal(fieldScrollOffset(156, viewport, { top: 30, bottom: 78 }, gap), 90);
  assert.equal(fieldScrollOffset(5, viewport, { top: 80, bottom: 128 }, gap), 0);
});

test('ô đã nhìn thấy không làm đổi vị trí cuộn', () => {
  assert.equal(fieldScrollOffset(135, viewport, { top: 120, bottom: 168 }, gap), 135);
});

test('nội dung nhiều dòng tăng chiều cao và bàn phím đổi kích thước', () => {
  const field = { top: 285, bottom: 429 };
  assert.equal(fieldScrollOffset(20, viewport, field, gap), 75);
  assert.equal(fieldScrollOffset(20, { top: 80, bottom: 340 }, field, gap), 125);
});

test('hộp thoại thấp ưu tiên chỗ cho ô nhập và không cuộn qua lại', () => {
  const small = { top: 0, bottom: 60 };
  assert.equal(fieldScrollOffset(0, small, { top: 20, bottom: 68 }, gap), 14);
  assert.equal(fieldScrollOffset(14, small, { top: 6, bottom: 54 }, gap), 14);
  assert.equal(fieldScrollOffset(30, small, { top: -20, bottom: 60 }, gap), 30);
});
