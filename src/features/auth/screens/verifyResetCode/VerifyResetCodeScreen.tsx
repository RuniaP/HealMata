import { Button } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenPlaceholder } from '../../../../components';
import type { AuthStackParamList } from '../../../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'VerifyResetCode'>;

export function VerifyResetCodeScreen({ navigation }: Props) {
  return (
    <ScreenPlaceholder title="Verify Reset Code">
      <Button
        title="Verify"
        onPress={() => navigation.navigate('ResetPassword', { resetToken: 'demo' })}
      />
      <Button title="Back" onPress={() => navigation.goBack()} />
    </ScreenPlaceholder>
  );
}