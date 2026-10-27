import { Button } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenPlaceholder } from '../../../components';
import type { AppStackParamList } from '../../../types';
import { useAuthStore } from '../../auth';

type Props = NativeStackScreenProps<AppStackParamList, 'FirstSetup'>;

export function FirstSetupScreen({ navigation }: Props) {
  const setFirstSetupCompleted = useAuthStore((s) => s.setFirstSetupCompleted);
  return (
    <ScreenPlaceholder title="First Setup">
      <Button
        title="Done"
        onPress={() => { setFirstSetupCompleted(true); navigation.replace('Home'); }}
      />
    </ScreenPlaceholder>
  );
}