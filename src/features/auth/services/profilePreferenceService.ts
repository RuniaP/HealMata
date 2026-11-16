import * as SecureStore from 'expo-secure-store';

// Nhớ hồ sơ đang dùng của từng tài khoản để mở lại app vẫn đúng hồ sơ. Không phải bí mật nhưng dùng chung SecureStore cho đơn giản.
const keyFor = (accountId: string) => `AUTH_ACTIVE_PROFILE_${accountId.replace(/[^A-Za-z0-9._-]/g, '_')}`;

export const profilePreferenceService = {
  async getActiveProfileId(accountId: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(keyFor(accountId));
    } catch {
      return null;
    }
  },
  async setActiveProfileId(accountId: string, profileId: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(keyFor(accountId), profileId);
    } catch {
      // không lưu được thì lần mở sau dùng hồ sơ đầu tiên
    }
  },
};
