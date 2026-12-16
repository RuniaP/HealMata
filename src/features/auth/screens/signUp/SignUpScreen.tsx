import React, { useEffect, useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, CheckboxRow, PasswordInput, PrimaryButton, ScreenContainer } from '../../../../components';
import type { AuthStackParamList } from '../../../../types';
import { AuthErrorState, TermsModal } from '../../components';
import { useAuthForm } from '../../hooks';
import { useAuthStore } from '../../stores';
import {
  normalizeEmail,
  TERMS_ERROR,
  validateConfirmPassword,
  validateEmail,
  validateName,
  validateNewPassword,
} from '../../validations';

type Props = NativeStackScreenProps<AuthStackParamList, 'SignUp'>;
const FIELDS = ['name', 'email', 'password', 'confirm'] as const;

export function SignUpScreen({ navigation }: Props) {
  const register = useAuthStore((s) => s.register);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [termsError, setTermsError] = useState<string | null>(null);
  const [showTerms, setShowTerms] = useState(false);
  const form = useAuthForm(FIELDS);

  useEffect(() => {
    clearError();
    return clearError;
  }, [clearError]);

  const onSubmit = async () => {
    const valid = form.applyErrors({
      name: validateName(name),
      email: validateEmail(email),
      password: validateNewPassword(password),
      confirm: validateConfirmPassword(password, confirm),
    });
    const termsOk = terms;
    setTermsError(termsOk ? null : TERMS_ERROR);
    if (!valid || !termsOk) return;
    // Đăng ký → gate xác minh email → (xác minh xong) phiên → FirstSetup (NR-03).
    const normalized = normalizeEmail(email);
    const outcome = await register({
      email: normalized,
      password,
      display_name: name.trim(),
      accepted_terms: terms,
    });
    if (outcome === 'VERIFY_EMAIL') navigation.navigate('VerifyEmail', { email: normalized });
  };

  return (
    <ScreenContainer title="Tạo tài khoản" onBack={() => navigation.navigate('Welcome')}>
      <AuthInput
        label="Tên hiển thị"
        value={name}
        {...form.field('name', setName)}
        autoComplete="name"
        editable={!isLoading}
      />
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
      <PasswordInput
        label="Nhập lại mật khẩu"
        value={confirm}
        {...form.field('confirm', setConfirm)}
        editable={!isLoading}
      />
      <CheckboxRow
        label="Tôi đã đọc điều khoản và chính sách riêng tư"
        checked={terms}
        onChange={(v) => {
          setTerms(v);
          setTermsError(null);
        }}
        error={termsError}
      />
      <PrimaryButton title="Đọc điều khoản và riêng tư" variant="ghost" onPress={() => setShowTerms(true)} />
      <AuthErrorState message={error} />
      <PrimaryButton title="Tạo tài khoản" onPress={onSubmit} loading={isLoading} />
      <PrimaryButton
        title="Đã có tài khoản? Đăng nhập"
        variant="ghost"
        disabled={isLoading}
        onPress={() => navigation.navigate('Login')}
      />
      <TermsModal visible={showTerms} onClose={() => setShowTerms(false)} />
    </ScreenContainer>
  );
}
