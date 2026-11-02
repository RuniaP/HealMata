import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { images } from '../../../../assets';
import { AuthInput, PasswordInput, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, sizes, spacing, typography } from '../../../../theme';
import type { AuthStackParamList } from '../../../../types';
import { useAuthStore } from '../../stores';
import { normalizeEmail, validateEmail, validatePassword } from '../../validations';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const completeAuth = useAuthStore((s) => s.completeAuth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});

  const onSubmit = () => {
    const next = { email: validateEmail(email), password: validatePassword(password) };
    setErrors(next);
    if (next.email || next.password) return;
    // TODO: POST /auth/login với normalizeEmail(email), lưu token, GET /auth/me
    void normalizeEmail(email);
    completeAuth(true);
  };

  return (
    <ScreenContainer>
      <Image source={images.logo} style={styles.logo} resizeMode="contain" />
      <Image source={images.mascot} style={styles.mascot} resizeMode="contain" />
      <Text style={styles.heading}>Chào bạn trở lại</Text>
      <Text style={styles.subtitle}>Cùng chăm sóc sức khỏe mỗi ngày.</Text>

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

      <PrimaryButton title="Đăng nhập" onPress={onSubmit} />
      <PrimaryButton title="Quên mật khẩu?" variant="ghost" onPress={() => navigation.navigate('RecoverAccount')} />

      <View style={styles.divider} />

      <View style={styles.providers}>
        <PrimaryButton
          title="Google"
          icon="logo-google"
          variant="secondary"
          style={styles.provider}
          onPress={() => navigation.navigate('LinkAccount', { provider: 'Google' })}
        />
        <PrimaryButton
          title="Facebook"
          icon="logo-facebook"
          variant="secondary"
          style={styles.provider}
          onPress={() => navigation.navigate('LinkAccount', { provider: 'Facebook' })}
        />
      </View>

      <PrimaryButton title="Tạo tài khoản bằng email" variant="ghost" onPress={() => navigation.navigate('SignUp')} />
      <Text style={styles.footer}>Bằng việc tiếp tục, bạn đã đọc các điều khoản.</Text>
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
  footer: { ...typography.caption, color: colors.textDisabled, textAlign: 'center', marginTop: spacing.md },
});
