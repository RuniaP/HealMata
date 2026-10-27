import { Button } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenPlaceholder } from '../../../../components';
import type { AuthStackParamList } from '../../../../types'
import { useAuthStore } from '../../stores';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { setStatus, setFirstSetupCompleted } = useAuthStore();
  return (
    <ScreenPlaceholder title="Login">
      <Button
        title="Fake login (existing user)"
        onPress={() => { setFirstSetupCompleted(true); setStatus('AUTHENTICATED'); }}
      />
      <Button
        title="Fake login (first setup required)"
        onPress={() => { setFirstSetupCompleted(false); setStatus('AUTHENTICATED'); }}
      />
      <Button title="Forgot password" onPress={() => navigation.navigate('ForgotPassword')} />
      <Button title="Back" onPress={() => navigation.navigate('Welcome')} />
    </ScreenPlaceholder>
  );
}