import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, PasswordInput, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AuthStackParamList } from '../../../../types';
import { useAuthStore } from '../../stores';
import { validateEmail, validatePassword } from '../../validations';

type Props = NativeStackScreenProps<AuthStackParamList, 'LinkAccount'>;

export function LinkAccountScreen({ navigation, route }: Props) {
  const completeAuth = useAuthStore((s) => s.completeAuth);
  const { provider } = route.params;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});

  const onSubmit = () => {
    const next = { email: validateEmail(email), password: validatePassword(password) };
    setErrors(next);
    if (next.email || next.password) return;
    // TODO: POST /auth/social-login kèm xác thực tài khoản hiện có để liên kết
    completeAuth(true);
  };

  return (
    <ScreenContainer title="Liên kết đăng nhập" onBack={() => navigation.goBack()}>
      <Text style={styles.heading}>Email đã có tài khoản</Text>
      <Text style={styles.note}>Xác thực tài khoản hiện có trước khi liên kết với {provider}.</Text>
      <AuthInput
        label="Email tài khoản hiện có"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <PasswordInput label="Mật khẩu" value={password} onChangeText={setPassword} error={errors.password} />
      <PrimaryButton title="Xác thực và liên kết" onPress={onSubmit} />
      <PrimaryButton title="Hủy liên kết" variant="ghost" onPress={() => navigation.navigate('Login')} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.subtitle, color: colors.textPrimary, marginBottom: spacing.sm },
  note: { ...typography.lead, color: colors.textSecondary, marginBottom: spacing.md },
});
