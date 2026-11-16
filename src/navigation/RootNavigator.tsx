import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types';
import { SessionExpiredPopup, SplashScreen, useAuthStore, useBootstrapAuth } from '../features/auth';
import { AppNavigator } from './AppNavigator';
import { AuthNavigator } from './AuthNavigator';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const splashDone = useBootstrapAuth();
  const authState = useAuthStore((s) => s.authState);

  // Store chỉ đổi state, navigation lắng nghe state để điều hướng (ASR-007).
  // AUTHENTICATING và SESSION_EXPIRED vẫn nằm trên Auth stack nên Login không bị unmount khi đang gọi API.
  const isChecking = !splashDone || authState === 'UNKNOWN' || authState === 'CHECKING_SESSION';
  const isAuthed = authState === 'AUTHENTICATED';

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isChecking ? (
        <Stack.Screen name="Splash" component={SplashScreen} />
      ) : isAuthed ? (
        <Stack.Screen name="App" component={AppNavigator} />
      ) : (
        <Stack.Screen name="Auth" component={AuthNavigator} />
      )}

      {authState === 'SESSION_EXPIRED' && (
        <Stack.Screen
          name="SessionExpiredPopup"
          component={SessionExpiredPopup}
          options={{ presentation: 'transparentModal', animation: 'fade', gestureEnabled: false }}
        />
      )}
    </Stack.Navigator>
  );
}
