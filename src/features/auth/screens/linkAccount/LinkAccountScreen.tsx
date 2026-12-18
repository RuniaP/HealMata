import { useTranslation } from '../../../../i18n/language';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, PasswordInput, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AuthStackParamList } from '../../../../types';
import { AuthErrorState } from '../../components';
import { useAuthForm } from '../../hooks';
import { useAuthStore } from '../../stores';
import { normalizeEmail, validateEmail, validatePassword } from '../../validations';

type Props = NativeStackScreenProps<AuthStackParamList, 'LinkAccount'>;
const FIELDS = ['email', 'password'] as const;

export function LinkAccountScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const linkIdentity = useAuthStore((s) => s.linkIdentity);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);
  const { provider } = route.params;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const form = useAuthForm(FIELDS);

  useEffect(() => {
    clearError();
    return clearError;
  }, [clearError]);

  const onSubmit = async () => {
    if (!form.applyErrors({ email: validateEmail(email), password: validatePassword(password) })) return;
    // POST /auth/identities/link: xác thực lại tài khoản cùng email rồi liên kết (s26).
    await linkIdentity({
      provider: provider === 'Facebook' ? 'facebook' : 'google',
      provider_token: 'pending-provider-sdk',
      email: normalizeEmail(email),
      password,
    });
  };

  return (
    <ScreenContainer title="Liên kết đăng nhập" onBack={() => navigation.goBack()}>
      <Text style={styles.heading}>{tr('Email đã có tài khoản')}</Text>
      <Text style={styles.note}>{tr('Xác thực tài khoản hiện có trước khi liên kết với')} {provider}.</Text>
      <AuthInput
        label="Email tài khoản hiện có"
        value={email}
        {...form.field('email', setEmail)}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <PasswordInput label="Mật khẩu" value={password} {...form.field('password', setPassword)} />
      <AuthErrorState message={error} />
      <PrimaryButton title="Xác thực và liên kết" onPress={onSubmit} loading={isLoading} />
      <PrimaryButton
        title="Hủy liên kết"
        variant="ghost"
        disabled={isLoading}
        onPress={() => navigation.navigate('Login')}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.subtitle, color: colors.textPrimary, marginBottom: spacing.sm },
  note: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.md },
});
