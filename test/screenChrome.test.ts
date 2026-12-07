import Module from 'module';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

// Khung chung của màn hình: thanh hồ sơ ("Đổi hồ sơ") hiện MẶC ĐỊNH ở mọi màn, giống nút quay lại (prototype).
// Kiểm tra cấu trúc nguồn + nạp module thật (bắt vòng phụ thuộc khi ScreenContainer dùng thanh hồ sơ).
const out: string[] = [];
const test = async (n: string, f: () => Promise<void> | void) => {
  try { await f(); out.push('PASS  ' + n); } catch (e) { out.push('FAIL  ' + n + ' -> ' + (e as Error).message); }
};
const SRC = path.resolve('src');
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const screens = walk(path.join(SRC, 'features')).filter((f) => /Screen\.tsx$/.test(f) && f.includes(`${path.sep}screens${path.sep}`));
const read = (f: string) => fs.readFileSync(f, 'utf8');
const rel = (f: string) => path.relative(SRC, f).split(path.sep).join('/');

// Màn được phép tắt thanh hồ sơ và lý do.
const OPT_OUT = new Map([
  ['features/home/screens/today/TodayScreen.tsx', 'thanh nằm dưới logo nên tự đặt vị trí'],
  ['features/profile/screens/select/ProfileSelectScreen.tsx', 'chính là màn chọn hồ sơ'],
  ['features/profile/screens/create/ProfileCreateScreen.tsx', 'đang tạo hồ sơ mới'],
]);

(async () => {
  await test('ScreenContainer hiện thanh hồ sơ mặc định (profileBar = true) ở cả hai kiểu bố cục', () => {
    const t = read(path.join(SRC, 'components/ScreenContainer.tsx'));
    assert.match(t, /profileBar = true/);
    assert.equal((t.match(/\{profileBar \? <ProfileSwitchBar \/> : null\}/g) ?? []).length, 2);
  });

  await test('không màn nào tự thêm thanh hồ sơ bằng tay (tránh hiện đôi), trừ màn Hôm nay', () => {
    const manual = screens.filter((f) => read(f).includes('<ProfileSwitchBar')).map(rel);
    assert.deepEqual(manual, ['features/home/screens/today/TodayScreen.tsx']);
  });

  await test('chỉ các màn trong danh sách cho phép mới tắt thanh hồ sơ', () => {
    const off = screens.filter((f) => /profileBar=\{false\}/.test(read(f))).map(rel).sort();
    assert.deepEqual(off, [...OPT_OUT.keys()].sort());
  });

  await test('mọi màn dùng ScreenContainer đều nhận thanh hồ sơ mặc định (trừ màn được phép tắt)', () => {
    const using = screens.filter((f) => read(f).includes('<ScreenContainer'));
    const withBar = using.filter((f) => !OPT_OUT.has(rel(f)));
    assert.ok(using.length >= 85, `chỉ tìm thấy ${using.length} màn dùng ScreenContainer`);
    assert.equal(withBar.length, using.length - OPT_OUT.size);
    // Màn không dùng ScreenContainer chỉ là màn khởi động/chào (chưa có hồ sơ).
    const without = screens.filter((f) => !read(f).includes('<ScreenContainer')).map(rel).sort();
    assert.deepEqual(without, ['features/auth/screens/splash/SplashScreen.tsx', 'features/auth/screens/welcome/WelcomeScreen.tsx']);
  });

  await test('nạp module thật: không vòng phụ thuộc, ProfileSwitchBar và ScreenContainer đều là hàm', async () => {
    (Module as any)._extensions['.png'] = (m: any) => { m.exports = 1; };
    (globalThis as any).__DEV__ = true;
    const rn = 'test/stubs/rn.ts';
    const map: Record<string, string> = { 'react-native': rn, 'react-native-safe-area-context': rn, '@expo/vector-icons': rn, 'expo-linear-gradient': rn, '@react-navigation/native': 'test/stubs/nav.ts', 'expo-secure-store': 'test/stubs/expo-secure-store.ts', 'expo-notifications': 'test/stubs/expo-notifications.ts' };
    const orig = (Module as any)._resolveFilename;
    (Module as any)._resolveFilename = function (req: string, ...a: any[]) { return orig.call(this, map[req] ? path.resolve(map[req]) : req, ...a); };
    try {
      const c: any = await import('../src/components');
      assert.equal(typeof c.ScreenContainer, 'function');
      assert.equal(typeof c.ProfileSwitchBar, 'function');
      const p: any = await import('../src/features/profile');
      assert.equal(p.ProfileSwitchBar, c.ProfileSwitchBar); // đường dẫn cũ vẫn dùng được cho màn Hôm nay
      for (const f of ['auth', 'home', 'medication', 'health', 'family', 'care', 'booking', 'consult', 'support', 'account']) {
        const m: any = await import(`../src/features/${f}`);
        assert.ok(Object.keys(m).length > 0, f);
      }
    } finally {
      (Module as any)._resolveFilename = orig;
    }
  });

  console.log(out.join('\n'));
  if (out.some((l) => l.startsWith('FAIL'))) process.exit(1);
})();
