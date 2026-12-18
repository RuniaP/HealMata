import { useTranslation } from '../../../i18n/language';
import { LanguageButton } from '../../../components/LanguageButton';
import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../../../components';
import { colors, radius, shadows, spacing, typography } from '../../../theme';

type Props = { visible: boolean; onClose: () => void };

/** F12: đọc điều khoản/riêng tư trong popup, quay lại vẫn giữ form và mật khẩu đang nhập. */
export function TermsModal({ visible, onClose }: Props) {
  const tr = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, { paddingBottom: spacing.smMd + insets.bottom }]}>
        <View style={styles.dialog}>
          <View style={styles.header}>
            <Text style={styles.title}>{tr('Điều khoản và quyền riêng tư')}</Text>
            <LanguageButton />
          </View>
          <Text style={styles.text}>
            {tr('Đây là nội dung giải thích cho bản mẫu, chưa phải chính sách dịch vụ chính thức.')}
          </Text>
          <PrimaryButton title="Đã đọc, quay lại" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end', padding: spacing.smMd },
  dialog: {
    backgroundColor: colors.surface,
    borderRadius: radius.modal,
    padding: spacing.lg - 2,
    gap: spacing.smMd,
    ...shadows.popup,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1, ...typography.heading, color: colors.textPrimary },
  text: { ...typography.body, color: colors.textSecondary },
});
