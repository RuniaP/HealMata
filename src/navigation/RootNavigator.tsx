import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types';
import {
  SplashScreen, SessionExpiredPopup, useAuthStore, useBootstrapAuth,
} from '../features/auth';
import { AuthNavigator } from './AuthNavigator';
import { AppNavigator } from './AppNavigator';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  useBootstrapAuth();
  const status = useAuthStore((s) => s.status);

  const isChecking = status === 'UNKNOWN' || status === 'CHECKING_SESSION';
  const isAuthed = status === 'AUTHENTICATED';

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isChecking ? (
        <Stack.Screen name="Splash" component={SplashScreen} />
      ) : isAuthed ? (
        <Stack.Screen name="App" component={AppNavigator} />
      ) : (
        <Stack.Screen name="Auth" component={AuthNavigator} />
      )}

      {status === 'SESSION_EXPIRED' && (
        <Stack.Screen
          name="SessionExpiredPopup"
          component={SessionExpiredPopup}
          options={{ presentation: 'transparentModal', animation: 'fade', gestureEnabled: false }}
        />
      )}
    </Stack.Navigator>
  );
}