import React, { useCallback } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSubjectAccess, type SubjectAccessKey } from '../../auth';
import { syncSharedProfiles } from '../services/sharedProfileSync';
import { AccessDeniedScreen } from './AccessDenied';

/**
 * Chặn màn hình khi hồ sơ đang xem là hồ sơ được chia sẻ mà grant không đủ quyền (prototype Flow 06: canRead/canWrite theo phạm vi).
 * Hồ sơ của chính mình luôn qua. Màn gốc không được dựng khi bị chặn nên không gọi API nào.
 */
export function withAccess<P extends object>(Screen: React.ComponentType<P>, need: SubjectAccessKey, title: string): React.ComponentType<P> {
  function Guarded(props: P) {
    const access = useSubjectAccess();
    const navigation = useNavigation();
    // Hồ sơ được chia sẻ: làm mới quyền mỗi lần vào màn, để việc giảm hoặc thu hồi quyền có hiệu lực ngay. Lỗi mạng giữ quyền đang có.
    useFocusEffect(
      useCallback(() => {
        if (access.isShared) void syncSharedProfiles().catch(() => undefined);
      }, [access.isShared]),
    );
    if (access[need]) return <Screen {...props} />;
    return <AccessDeniedScreen title={title} onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined} />;
  }
  Guarded.displayName = `withAccess(${Screen.displayName ?? Screen.name ?? 'Screen'})`;
  return Guarded;
}
