import { useTranslation } from '../../../../i18n/language';
import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AuthStackParamList } from '../../../../types';
import { AuthErrorState } from '../../components';
import { useAuthForm } from '../../hooks';
import { authService } from '../../services';
import { toAuthErrorMessage } from '../../utils';
import { normalizeEmail, validateEmail } from '../../validations';

type Props = NativeStackScreenProps<AuthStackParamList, 'RecoverAccount'>;
const FIELDS = ['email'] as const;

/** Tìm lại tài khoản (HM-SCR-25, handoff: POST /auth/recoveries). */
export function RecoverAccountScreen({ navigation }: Props) {
  const tr = useTranslation();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const form = useAuthForm(FIELDS);

  const onSubmit = async () => {
    if (submitting) return;
    setApiError(null);
    if (!form.applyErrors({ email: validateEmail(email) })) return;

    const normalized = normalizeEmail(email);
    setSubmitting(true);
    try {
      await authService.requestRecovery(normalized);
      navigation.navigate('ResetPassword', { email: normalized });
    } catch (e) {
      setApiError(toAuthErrorMessage(e, 'recovery'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer title="Tìm lại tài khoản" onBack={() => navigation.goBack()}>
      <Text style={styles.note}>
        {tr('Nhập email để nhận hướng dẫn. Phản hồi không cho biết email có tồn tại hay không.')}
      </Text>
      <AuthInput
        label="Email"
        value={email}
        {...form.field('email', setEmail)}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        editable={!submitting}
      />
      <AuthErrorState message={apiError} />
      <PrimaryButton title="Gửi hướng dẫn" onPress={onSubmit} loading={submitting} />
      <PrimaryButton
        title="Quay lại đăng nhập"
        variant="ghost"
        disabled={submitting}
        onPress={() => navigation.navigate('Login')}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  note: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.md },
});
