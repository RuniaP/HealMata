import { useTranslation } from '../i18n/language';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useConnectivityStore } from '../services/connectivity';
import { colors, spacing, typography } from '../theme';

/** Banner khi offline (prototype Flow 09): dữ liệu mới có thể chỉ được lưu trên máy. */
export function OfflineBanner() {
  const tr = useTranslation();
  const offline = useConnectivityStore((s) => !s.online || s.simulatedOffline);
  if (!offline) return null;
  return (
    <Text style={styles.banner} accessibilityRole="alert">
      {tr('Bạn đang offline · Dữ liệu mới có thể chỉ được lưu trên máy.')}
    </Text>
  );
}

const styles = StyleSheet.create({
  banner: {
    ...typography.lead,
    color: colors.warning,
    backgroundColor: colors.warningSurface,
    borderColor: colors.warningBorder,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.smMd,
    overflow: 'hidden',
  },
});
