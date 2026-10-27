import { ActivityIndicator } from 'react-native';
import { ScreenPlaceholder } from '../../../../components';

export function SplashScreen() {
  return (
    <ScreenPlaceholder title="Splash">
      <ActivityIndicator />
    </ScreenPlaceholder>
  );
}