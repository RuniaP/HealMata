import { View, Text, StyleSheet } from 'react-native';
import { PrimaryButton } from '../../../components';
import { colors, radius, shadows, spacing, typography } from '../../../theme';
import { useAuthStore } from '../stores';

export function SessionExpiredPopup() {
  const setStatus = useAuthStore((s) => s.setStatus);
  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.title}>Phiên đăng nhập đã hết hạn</Text>
        <PrimaryButton title="Đăng nhập lại" onPress={() => setStatus('UNAUTHENTICATED')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: `${colors.shadow}80`, // 50% đen
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    alignSelf: 'stretch',
    backgroundColor: colors.surface,
    borderRadius: radius.modal,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadows.popup,
  },
  title: { ...typography.heading, color: colors.textPrimary },
});