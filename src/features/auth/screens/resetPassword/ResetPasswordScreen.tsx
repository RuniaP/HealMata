import { Button } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenPlaceholder } from '../../../../components';
import type { AuthStackParamList } from '../../../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'ResetPassword'>;

export function ResetPasswordScreen({ navigation }: Props) {
  return (
    <ScreenPlaceholder title="Reset Password">
      {/* NR-04: reset xong phải login lại */}
      <Button title="Reset success" onPress={() => navigation.navigate('Login')} />
      <Button title="Back" onPress={() => navigation.goBack()} />
    </ScreenPlaceholder>
  );
}