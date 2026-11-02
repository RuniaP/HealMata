import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PrimaryButton } from '../../../components';
import { colors, radius, shadows, spacing, typography } from '../../../theme';
import { useAuthStore } from '../stores';

/** SES-003: popup không đóng khi chạm ra ngoài, chỉ có nút "Đăng nhập lại". */
export function SessionExpiredPopup() {
  const setStatus = useAuthStore((s) => s.setStatus);
  return (
    <View style={styles.overlay}>
      <View style={styles.dialog}>
        <Text style={styles.title}>Phiên đăng nhập đã hết hạn</Text>
        <Text style={styles.text}>Vui lòng đăng nhập lại để tiếp tục.</Text>
        <PrimaryButton title="Đăng nhập lại" onPress={() => setStatus('UNAUTHENTICATED')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
    padding: spacing.smMd - 2,
    paddingBottom: spacing.lg + 2,
  },
  dialog: {
    backgroundColor: colors.surface,
    borderRadius: radius.modal,
    padding: spacing.lg - 2,
    gap: spacing.smMd - 2,
    ...shadows.popup,
  },
  title: { ...typography.heading, color: colors.textPrimary },
  text: { ...typography.lead, color: colors.textSecondary, marginBottom: spacing.sm },
});
