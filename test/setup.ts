import Module from 'module'; import path from 'path';
(globalThis as any).__DEV__ = true;
const rn = 'test/stubs/rn.ts';
const map: Record<string, string> = {
  'react-native': rn, 'react-native-safe-area-context': rn, '@expo/vector-icons': rn, 'expo-linear-gradient': rn,
  'expo-secure-store': 'test/stubs/expo-secure-store.ts', 'expo-notifications': 'test/stubs/expo-notifications.ts',
};
const orig = (Module as any)._resolveFilename;
(Module as any)._resolveFilename = function (req: string, ...a: any[]) { return orig.call(this, map[req] ? path.resolve(map[req]) : req, ...a); };
