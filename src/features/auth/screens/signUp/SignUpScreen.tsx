import { Button } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenPlaceholder } from '../../../../components';
import type { AuthStackParamList } from '../../../../types';
import { useAuthStore } from '../../stores';

type Props = NativeStackScreenProps<AuthStackParamList, 'SignUp'>;

export function SignUpScreen({ navigation }: Props) {
  const { setStatus, setFirstSetupCompleted } = useAuthStore();
  return (
    <ScreenPlaceholder title="Sign Up">
      {/* NR-03: đăng ký xong phải qua FirstSetup */}
      <Button
        title="Fake register"
        onPress={() => { setFirstSetupCompleted(false); setStatus('AUTHENTICATED'); }}
      />
      <Button title="Back" onPress={() => navigation.goBack()} />
    </ScreenPlaceholder>
  );
}