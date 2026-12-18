import { useTranslation } from '../../../../i18n/language';
import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, radius, sizes, spacing, typography } from '../../../../theme';
import type { AuthStackParamList } from '../../../../types';
import { AuthErrorState } from '../../components';
import { useAuthForm, useCountdown } from '../../hooks';
import { authService } from '../../services';
import { useAuthStore } from '../../stores';
import { toAuthErrorMessage } from '../../utils';
import { validateCode } from '../../validations';

type Props = NativeStackScreenProps<AuthStackParamList, 'VerifyEmail'>;
const FIELDS = ['code'] as const;
const RESEND_AFTER_SECONDS = 60;

/** Xác minh email (prototype HM-SCR-24, handoff: POST /auth/email-verifications/confirm). */
export function VerifyEmailScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { email } = route.params;
  const confirmEmail = useAuthStore((s) => s.confirmEmail);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);
  const [code, setCode] = useState('');
  const [resending, setResending] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);
  const form = useAuthForm(FIELDS);
  const countdown = useCountdown(RESEND_AFTER_SECONDS);

  useEffect(() => {
    clearError();
    return clearError;
  }, [clearError]);

  const onSubmit = async () => {
    if (resending || isLoading) return;
    setResendError(null);
    if (!form.applyErrors({ code: validateCode(code) })) return;
    // Thành công: Root tự chuyển sang FirstSetup (chưa có hồ sơ) hoặc Home.
    const outcome = await confirmEmail({ email, code: code.trim() });
    if (outcome === 'EMAIL_VERIFIED') {
      Alert.alert(tr('Xác minh thành công'), tr('Hãy đăng nhập bằng tài khoản vừa xác minh.'));
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
    }
  };

  const onResend = async () => {
    if (countdown.isRunning || resending || isLoading) return;
    setResendError(null);
    clearError();
    setResending(true);
    try {
      const res = await authService.sendEmailVerification(email);
      setCode('');
      countdown.restart(res.resend_after ?? RESEND_AFTER_SECONDS);
    } catch (e) {
      setResendError(toAuthErrorMessage(e));
    } finally {
      setResending(false);
    }
  };

  return (
    <ScreenContainer title="Xác minh email" onBack={() => navigation.goBack()}>
      <View style={styles.iconBox}>
        <Ionicons name="mail-outline" size={sizes.icon.lg} color={colors.success} />
      </View>
      <Text style={styles.title}>{tr('Kiểm tra hộp thư của bạn')}</Text>
      <Text style={styles.note}>{tr('Mã đã gửi tới')} {email}</Text>
      <AuthInput
        label="Mã xác minh"
        value={code}
        {...form.field('code', setCode)}
        keyboardType="number-pad"
        maxLength={6}
        placeholder="6 chữ số"
        editable={!isLoading && !resending}
      />
      <AuthErrorState message={error ?? resendError} />
      <PrimaryButton title="Xác minh email" onPress={onSubmit} loading={isLoading} disabled={resending} />
      <PrimaryButton
        title={countdown.isRunning ? `Gửi lại mã sau ${countdown.seconds}s` : 'Gửi lại mã'}
        variant="ghost"
        loading={resending}
        disabled={countdown.isRunning || isLoading}
        onPress={onResend}
      />
      <PrimaryButton title="Sửa email" variant="ghost" disabled={isLoading} onPress={() => navigation.goBack()} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  iconBox: {
    width: sizes.largeIcon.size,
    height: sizes.largeIcon.size,
    borderRadius: radius.lg,
    backgroundColor: colors.successSurface,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  title: { ...typography.heading, color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.sm },
  note: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg },
});
