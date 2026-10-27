import { Button } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenPlaceholder } from '../../../../components';
import type { AuthStackParamList } from '../../../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

export function WelcomeScreen({ navigation }: Props) {
  return (
    <ScreenPlaceholder title="Welcome">
      <Button title="Login" onPress={() => navigation.navigate('Login')} />
      <Button title="Create Account" onPress={() => navigation.navigate('SignUp')} />
    </ScreenPlaceholder>
  );
}