import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, radius, sizes, spacing, typography } from '../../../../theme';
import type { AuthStackParamList } from '../../../../types';
import { useAuthStore } from '../../stores';
import { DEMO_VERIFICATION_CODE } from '../../utils';
import { validateCode } from '../../validations';

type Props = NativeStackScreenProps<AuthStackParamList, 'VerifyEmail'>;

export function VerifyEmailScreen({ navigation, route }: Props) {
  const completeAuth = useAuthStore((s) => s.completeAuth);
  const { email } = route.params;
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onSubmit = () => {
    const err = validateCode(code);
    if (err) return setError(err);
    // TODO: POST /auth/verify-email. Hiện dùng mã mẫu của prototype.
    if (code.trim() !== DEMO_VERIFICATION_CODE) return setError('Mã xác nhận không đúng');
    setError(null);
    completeAuth(false); // đăng ký xong phải qua FirstSetup (NR-03)
  };

  return (
    <ScreenContainer title="Xác minh email" onBack={() => navigation.goBack()}>
      <View style={styles.iconBox}>
        <Ionicons name="mail-outline" size={sizes.icon.lg} color={colors.success} />
      </View>
      <Text style={styles.title}>Kiểm tra hộp thư của bạn</Text>
      <Text style={styles.note}>Mã đã gửi tới {email}</Text>
      <AuthInput
        label="Mã xác minh"
        value={code}
        onChangeText={setCode}
        error={error}
        keyboardType="number-pad"
        maxLength={6}
        placeholder="6 chữ số"
      />
      <PrimaryButton title="Xác minh email" onPress={onSubmit} />
      <PrimaryButton
        title="Gửi lại mã"
        variant="ghost"
        onPress={() => Alert.alert('Đã gửi lại mã', 'Vui lòng kiểm tra hộp thư của bạn.')}
      />
      <PrimaryButton title="Sửa email" variant="ghost" onPress={() => navigation.goBack()} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  iconBox: {
    width: sizes.largeIcon.size,
    height: sizes.largeIcon.size,
    borderRadius: radius.lg,
    backgroundColor: colors.successSurface,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  title: { ...typography.heading, color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.sm },
  note: { ...typography.lead, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg },
});
