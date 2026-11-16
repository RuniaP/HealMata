import React from 'react';
import { ScreenContainer, PrimaryButton } from '../../../components';
import { useAuthStore } from '../../auth';

/** Cá nhân (placeholder). Nút test 401 chỉ dùng khi dev. */
export function AccountScreen() {
  const logout = useAuthStore((s) => s.logout);
  const setSessionExpired = useAuthStore((s) => s.setSessionExpired);
  return (
    <ScreenContainer edges={['top']} title="Cá nhân">
      <PrimaryButton title="Đăng xuất" variant="secondary" onPress={() => void logout()} />
      {__DEV__ ? <PrimaryButton title="Test: giả lập API 401" variant="ghost" onPress={() => void setSessionExpired()} /> : null}
    </ScreenContainer>
  );
}
