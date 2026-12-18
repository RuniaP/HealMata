import { useTranslation } from '../../../../i18n/language';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, PasswordInput, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AuthStackParamList } from '../../../../types';
import { AuthErrorState } from '../../components';
import { useAuthForm, useCountdown } from '../../hooks';
import { authService } from '../../services';
import { toAuthErrorMessage } from '../../utils';
import { validateCode, validateConfirmPassword, validateNewPassword } from '../../validations';

type Props = NativeStackScreenProps<AuthStackParamList, 'ResetPassword'>;
const FIELDS = ['code', 'password', 'confirm'] as const;
const OTP_LENGTH = 6;
const RESEND_AFTER_SECONDS = 60;

/** Đặt lại mật khẩu (HM-SCR-25 phần 2, handoff: POST /auth/recoveries/confirm): mã và mật khẩu mới trong một bước. */
export function ResetPasswordScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { email } = route.params;
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const form = useAuthForm(FIELDS);
  const countdown = useCountdown(RESEND_AFTER_SECONDS);

  const onSubmit = async () => {
    if (submitting) return;
    setApiError(null);
    const valid = form.applyErrors({
      code: validateCode(code, OTP_LENGTH),
      password: validateNewPassword(password),
      confirm: validateConfirmPassword(password, confirm),
    });
    if (!valid) return;

    setSubmitting(true);
    try {
      await authService.confirmRecovery({ email, code: code.trim(), new_password: password });
      Alert.alert(tr('Đã đổi mật khẩu'), tr('Hãy đăng nhập lại bằng mật khẩu mới.'));
      navigation.navigate('Login');
    } catch (e) {
      const message = toAuthErrorMessage(e, 'recovery');
      // Mã sai/hết hạn hiện ngay cạnh ô nhập mã, các lỗi khác hiện thành khối thông báo.
      if (message === 'Mã xác nhận không đúng' || message === 'Mã xác nhận đã hết hạn') form.applyErrors({ code: message });
      else setApiError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const onResend = async () => {
    if (countdown.isRunning || resending) return;
    setApiError(null);
    setResending(true);
    try {
      const res = await authService.requestRecovery(email);
      countdown.restart(res.resend_after ?? RESEND_AFTER_SECONDS);
    } catch (e) {
      setApiError(toAuthErrorMessage(e, 'recovery'));
    } finally {
      setResending(false);
    }
  };

  return (
    <ScreenContainer title="Tạo mật khẩu mới" onBack={() => navigation.goBack()}>
      <Text style={styles.note}>{tr(`Nhập mã ${OTP_LENGTH} số đã gửi tới ${email}.`)}</Text>
      <AuthInput
        label="Mã khôi phục"
        value={code}
        {...form.field('code', setCode)}
        keyboardType="number-pad"
        maxLength={OTP_LENGTH}
        editable={!submitting}
      />
      <PasswordInput label="Mật khẩu mới" value={password} {...form.field('password', setPassword)} editable={!submitting} />
      <PasswordInput label="Nhập lại" value={confirm} {...form.field('confirm', setConfirm)} editable={!submitting} />
      <AuthErrorState message={apiError} />
      <PrimaryButton title="Lưu thay đổi" onPress={onSubmit} loading={submitting} />
      <PrimaryButton
        title={countdown.isRunning ? `Gửi lại mã sau ${countdown.seconds}s` : 'Gửi lại mã'}
        variant="ghost"
        loading={resending}
        disabled={countdown.isRunning || submitting}
        onPress={onResend}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  note: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.md },
});
