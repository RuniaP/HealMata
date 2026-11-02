import React, { useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, CheckboxRow, PasswordInput, PrimaryButton, ScreenContainer } from '../../../../components';
import type { AuthStackParamList } from '../../../../types';
import { useAuthStore } from '../../stores';
import {
  normalizeEmail,
  TERMS_ERROR,
  validateConfirmPassword,
  validateEmail,
  validateName,
  validatePassword,
} from '../../validations';

type Props = NativeStackScreenProps<AuthStackParamList, 'SignUp'>;

export function SignUpScreen({ navigation }: Props) {
  const setProfile = useAuthStore((s) => s.setProfile);
  const profile = useAuthStore((s) => s.profile);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const onSubmit = () => {
    const next = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: validateConfirmPassword(password, confirm),
      terms: terms ? null : TERMS_ERROR,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    // TODO: POST /auth/register, báo lỗi "Email đã được sử dụng" nếu trùng
    setProfile({ ...profile, name: name.trim() });
    navigation.navigate('VerifyEmail', { email: normalizeEmail(email) });
  };

  return (
    <ScreenContainer title="Tạo tài khoản" onBack={() => navigation.goBack()}>
      <AuthInput label="Tên hiển thị" value={name} onChangeText={setName} error={errors.name} autoComplete="name" />
      <AuthInput
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
      />
      <PasswordInput label="Mật khẩu" value={password} onChangeText={setPassword} error={errors.password} />
      <PasswordInput label="Nhập lại mật khẩu" value={confirm} onChangeText={setConfirm} error={errors.confirm} />
      <CheckboxRow
        label="Tôi đã đọc điều khoản và chính sách riêng tư"
        checked={terms}
        onChange={setTerms}
        error={errors.terms}
      />
      <PrimaryButton title="Tạo tài khoản" onPress={onSubmit} />
      <PrimaryButton title="Đã có tài khoản? Đăng nhập" variant="ghost" onPress={() => navigation.navigate('Login')} />
    </ScreenContainer>
  );
}
