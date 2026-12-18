import assert from 'node:assert/strict';
import { test } from 'node:test';
import english from '../src/i18n/en.json';
import { translator } from '../src/i18n/translate';
import { CHECKIN_QUESTIONS } from '../src/features/health/utils/healthMeta';

const vi = translator('vi');
const en = translator('en');

test('Switching language preserves the original UI text and optional errors', () => {
  assert.equal(en('Đăng nhập'), 'Sign in');
  assert.equal(en('Vui lòng nhập mật khẩu'), 'Enter your password');
  assert.equal(vi('Vui lòng nhập mật khẩu'), 'Vui lòng nhập mật khẩu');
  assert.equal(en(undefined), undefined);
  assert.equal(en(null), null);
  assert.equal(en('unknown message'), 'unknown message');
});

test('All templates preserve parameters, including Vietnamese and special characters', () => {
  for (const [source, target] of Object.entries(english)) {
    assert.ok(target.trim());
    assert.equal(source.split('{}').length, target.split('{}').length, source);
    const fill = (value: string) => {
      let index = 0;
      return value.replace(/\{\}/g, () => `A${index++}-$&`);
    };
    assert.equal(en(fill(source)), fill(target), source);
    assert.equal(vi(fill(source)), fill(source), source);
  }
  assert.equal(en('Lời mời cho Đăng nhập'), 'Invitation for Đăng nhập');
  assert.equal(en('Đang xem hồ sơ Ngọc Mai. Đổi hồ sơ'), 'Viewing Ngọc Mai. Switch profile');
});

test('Tab labels and weekday options work together', () => {
  assert.deepEqual(['Hôm nay', 'Thuốc', 'Sức khỏe', 'Gia đình', 'Cá nhân'].map(en),
    ['Today', 'Medication', 'Health', 'Family', 'Profile']);
  assert.equal(en('Ngày trong tuần · T2, T5, CN'), 'Days of the week · Mon, Thu, Sun');
  assert.equal(en('20:00 · Hằng ngày'), '20:00 · Daily');
});

test('Check-in questions and choices translate while answer codes remain unchanged', () => {
  const before = JSON.stringify(CHECKIN_QUESTIONS);
  for (const question of CHECKIN_QUESTIONS) {
    assert.notEqual(en(question.title), question.title);
    for (const { label } of question.options) assert.notEqual(en(label), label);
  }
  assert.equal(en('Câu 2 / 6'), 'Question 2 / 6');
  assert.equal(en('5 giờ'), '5 hours');
  assert.equal(JSON.stringify(CHECKIN_QUESTIONS), before);
});
