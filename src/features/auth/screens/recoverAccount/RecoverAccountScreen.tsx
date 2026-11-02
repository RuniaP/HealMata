import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AuthStackParamList } from '../../../../types';
import { normalizeEmail, validateEmail } from '../../validations';

type Props = NativeStackScreenProps<AuthStackParamList, 'RecoverAccount'>;

export function RecoverAccountScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onSubmit = () => {
    const err = validateEmail(email);
    setError(err);
    if (err) return;
    // TODO: POST /auth/forgot-password. Phản hồi không tiết lộ email có tồn tại hay không.
    navigation.navigate('ResetPassword', { email: normalizeEmail(email) });
  };

  return (
    <ScreenContainer title="Tìm lại tài khoản" onBack={() => navigation.goBack()}>
      <Text style={styles.note}>
        Nhập email để nhận hướng dẫn. Phản hồi không cho biết email có tồn tại hay không.
      </Text>
      <AuthInput
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={error}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
      />
      <PrimaryButton title="Gửi hướng dẫn" onPress={onSubmit} />
      <PrimaryButton title="Quay lại đăng nhập" variant="ghost" onPress={() => navigation.navigate('Login')} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  note: { ...typography.lead, color: colors.textSecondary, marginBottom: spacing.md },
});
