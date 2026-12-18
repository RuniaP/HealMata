import { useTranslation } from '../../../../i18n/language';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { images } from '../../../../assets';
import { AuthInput, PasswordInput, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, sizes, spacing, typography } from '../../../../theme';
import type { AuthStackParamList } from '../../../../types';
import { AuthErrorState } from '../../components';
import { useAuthForm } from '../../hooks';
import { useAuthStore } from '../../stores';
import { AUTH_USE_MOCK, DEMO_ACCOUNT, GROUP_BACKEND } from '../../utils';
import { normalizeEmail, validateEmail, validatePassword } from '../../validations';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;
const FIELDS = ['email', 'password'] as const;

export function LoginScreen({ navigation }: Props) {
  const tr = useTranslation();
  const login = useAuthStore((s) => s.login);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const form = useAuthForm(FIELDS);

  useEffect(() => {
    clearError();
    return clearError;
  }, [clearError]);

  const onSubmit = async () => {
    const valid = form.applyErrors({ email: validateEmail(email), password: validatePassword(password) });
    if (!valid) return;
    const email_ = normalizeEmail(email);
    const outcome = await login({ email: email_, password });
    // AUTHENTICATED: Root tự chuyển sang App.
    if (outcome === 'VERIFY_EMAIL') navigation.navigate('VerifyEmail', { email: email_ });
  };

  return (
    <ScreenContainer onBack={() => navigation.navigate('Welcome')}>
      <Image source={images.logo} style={styles.logo} resizeMode="contain" />
      <Image source={images.mascot} style={styles.mascot} resizeMode="contain" />
      <Text style={styles.heading}>{tr('Chào bạn trở lại')}</Text>
      <Text style={styles.subtitle}>{tr('Cùng chăm sóc sức khỏe mỗi ngày.')}</Text>

      <AuthInput
        label="Email"
        value={email}
        {...form.field('email', setEmail)}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        editable={!isLoading}
      />
      <PasswordInput label="Mật khẩu" value={password} {...form.field('password', setPassword)} editable={!isLoading} />

      {__DEV__ && AUTH_USE_MOCK ? (
        <PrimaryButton
          title="Điền tài khoản demo"
          variant="ghost"
          disabled={isLoading}
          onPress={() => {
            setEmail(DEMO_ACCOUNT.email);
            setPassword(DEMO_ACCOUNT.password);
            form.clearError('email');
            form.clearError('password');
          }}
        />
      ) : null}
      <AuthErrorState message={error} />
      <PrimaryButton title="Đăng nhập" onPress={onSubmit} loading={isLoading} />
      <PrimaryButton
        title="Quên mật khẩu?"
        variant="ghost"
        disabled={isLoading}
        onPress={() => navigation.navigate('RecoverAccount')}
      />

      <View style={styles.divider} />

      <View style={styles.providers}>
        <PrimaryButton
          title="Google"
          icon="logo-google"
          variant="secondary"
          style={styles.provider}
          disabled={isLoading || GROUP_BACKEND}
          onPress={() => navigation.navigate('LinkAccount', { provider: 'Google' })}
        />
        <PrimaryButton
          title="Facebook"
          icon="logo-facebook"
          variant="secondary"
          style={styles.provider}
          disabled={isLoading || GROUP_BACKEND}
          onPress={() => navigation.navigate('LinkAccount', { provider: 'Facebook' })}
        />
      </View>
      {GROUP_BACKEND ? <Text style={styles.footer}>{tr('Đăng nhập mạng xã hội chưa được tích hợp.')}</Text> : null}

      <PrimaryButton
        title="Tạo tài khoản bằng email"
        variant="ghost"
        disabled={isLoading}
        onPress={() => navigation.navigate('SignUp')}
      />
      <Text style={styles.footer}>{tr('Bằng việc tiếp tục, bạn đã đọc các điều khoản.')}</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  logo: { width: sizes.authLogo.width, height: sizes.authLogo.height, alignSelf: 'center', marginTop: spacing.smMd, marginBottom: spacing.lg - 2 },
  mascot: { width: sizes.mascot.width, height: sizes.mascot.height, alignSelf: 'center', marginBottom: spacing.md },
  heading: { ...typography.hero, color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.sm },
  subtitle: { ...typography.lead, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg - 2 },
  divider: { height: 1, backgroundColor: colors.divider, marginVertical: spacing.md - 2 },
  providers: { flexDirection: 'row', gap: spacing.sm + 2 },
  provider: { flex: 1 },
  footer: { ...typography.helper, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.md },
});
