import React, { useState } from 'react';
import { Alert } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, PasswordInput, PrimaryButton, ScreenContainer } from '../../../../components';
import type { AuthStackParamList } from '../../../../types';
import { DEMO_VERIFICATION_CODE } from '../../utils';
import { validateCode, validateConfirmPassword, validatePassword } from '../../validations';

type Props = NativeStackScreenProps<AuthStackParamList, 'ResetPassword'>;

export function ResetPasswordScreen({ navigation }: Props) {
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const onSubmit = () => {
    const next = {
      code: validateCode(code),
      password: validatePassword(password),
      confirm: validateConfirmPassword(password, confirm),
    };
    if (!next.code && code.trim() !== DEMO_VERIFICATION_CODE) next.code = 'Mã xác nhận không đúng';
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    // TODO: POST /auth/reset-password
    Alert.alert('Đã đổi mật khẩu', 'Hãy đăng nhập lại bằng mật khẩu mới.');
    navigation.navigate('Login'); // NR-04: reset xong phải đăng nhập lại
  };

  return (
    <ScreenContainer title="Tạo mật khẩu mới" onBack={() => navigation.goBack()}>
      <AuthInput
        label="Mã khôi phục"
        value={code}
        onChangeText={setCode}
        error={errors.code}
        keyboardType="number-pad"
        maxLength={6}
      />
      <PasswordInput label="Mật khẩu mới" value={password} onChangeText={setPassword} error={errors.password} />
      <PasswordInput label="Nhập lại" value={confirm} onChangeText={setConfirm} error={errors.confirm} />
      <PrimaryButton title="Lưu thay đổi" onPress={onSubmit} />
    </ScreenContainer>
  );
}
