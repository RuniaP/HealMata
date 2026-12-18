import { LanguageButton } from '../../../components/LanguageButton';
import { useTranslation } from '../../../i18n/language';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../../../components';
import { colors, radius, shadows, spacing, typography } from '../../../theme';
import { useAuthStore } from '../stores';

/** SES-003: popup không đóng khi chạm ra ngoài, chỉ có nút "Đăng nhập lại". */
export function SessionExpiredPopup() {
  const tr = useTranslation();
  const insets = useSafeAreaInsets();
  const acknowledge = useAuthStore((s) => s.acknowledgeSessionExpired);
  return (
    <View style={[styles.overlay, { paddingBottom: spacing.lg + 2 + insets.bottom }]}>
      <View style={styles.dialog}>
        <View style={styles.header}>
          <Text style={styles.title}>{tr('Phiên đăng nhập đã hết hạn')}</Text>
          <LanguageButton />
        </View>
        <Text style={styles.text}>{tr('Vui lòng đăng nhập lại để tiếp tục.')}</Text>
        <PrimaryButton title="Đăng nhập lại" onPress={acknowledge} />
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
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1, ...typography.heading, color: colors.textPrimary },
  text: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.sm },
});
