import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { translator, type Language } from './translate';

const KEY = 'healmata.language';
type Preference = { language: Language; ready: boolean };
export const useLanguage = create<Preference>(() => ({ language: 'vi', ready: false }));

export async function loadLanguage() {
  const stored = await SecureStore.getItemAsync(KEY).catch(() => null);
  if (!useLanguage.getState().ready) {
    useLanguage.setState({ language: stored === 'en' ? 'en' : 'vi', ready: true });
  }
}

// Apply immediately. Serialize writes so rapid changes persist in the same order.
let saving = Promise.resolve();
export function selectLanguage(language: Language) {
  useLanguage.setState({ language, ready: true });
  saving = saving.then(() => SecureStore.setItemAsync(KEY, language)).catch(() => {
    if (__DEV__) console.warn('Unable to save language preference');
  });
  return saving;
}

export const getApiLocale = (): Language => useLanguage.getState().language;

export function useTranslation() {
  return translator(useLanguage((state) => state.language));
}
