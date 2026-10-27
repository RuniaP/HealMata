import { Button } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenPlaceholder } from '../../../../components';
import type { AuthStackParamList } from '../../../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

export function ForgotPasswordScreen({ navigation }: Props) {
  return (
    <ScreenPlaceholder title="Forgot Password">
      <Button
        title="Send OTP"
        onPress={() => navigation.navigate('VerifyResetCode', { resetRequestId: 'demo' })}
      />
      <Button title="Back" onPress={() => navigation.goBack()} />
    </ScreenPlaceholder>
  );
}