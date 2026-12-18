import { useTranslation } from '../i18n/language';
import { LanguageButton } from './LanguageButton';
import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadows, spacing, typography } from '../theme';
import { KeyboardAwareScrollView } from './KeyboardAwareScrollView';
import { PrimaryButton } from './PrimaryButton';

type Action = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
};

type Props = {
  visible: boolean;
  title: string;
  message?: string;
  /** Nội dung thêm giữa lời nhắn và các nút (ví dụ ô nhập xác nhận). */
  children?: React.ReactNode;
  actions: Action[];
  onRequestClose: () => void;
};

/** Hộp thoại xác nhận dạng bottom sheet (popup HM-POP của prototype). */
export function ConfirmDialog({ visible, title, message, children, actions, onRequestClose }: Props) {
  const tr = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onRequestClose}>
      <KeyboardAwareScrollView
        style={styles.overlay}
        contentContainerStyle={[styles.content, { paddingBottom: spacing.smMd + insets.bottom }]}
      >
        <View style={styles.dialog}>
          <View style={styles.header}>
            <Text style={styles.title}>{tr(title)}</Text>
            <LanguageButton />
          </View>
          {message ? <Text style={styles.message}>{tr(message)}</Text> : null}
          {children}
          {actions.map((a) => (
            <PrimaryButton key={a.title} title={a.title} variant={a.variant} loading={a.loading} onPress={a.onPress} />
          ))}
        </View>
      </KeyboardAwareScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { backgroundColor: colors.overlay },
  content: { flexGrow: 1, justifyContent: 'flex-end', padding: spacing.smMd },
  dialog: {
    backgroundColor: colors.surface,
    borderRadius: radius.modal,
    padding: spacing.lg - 2,
    gap: spacing.smMd - 2,
    ...shadows.popup,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1, ...typography.heading, color: colors.textPrimary },
  message: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.sm },
});
