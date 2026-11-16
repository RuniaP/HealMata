import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../types';
import {
  LinkAccountScreen,
  LoginScreen,
  RecoverAccountScreen,
  ResetPasswordScreen,
  SignUpScreen,
  VerifyEmailScreen,
  WelcomeScreen,
  useAuthStore,
} from '../features/auth';

const Stack = createNativeStackNavigator<AuthStackParamList>();

// Chưa đăng nhập / logout → Welcome. Hết phiên → vào thẳng Login (nút "Đăng nhập lại").
export function AuthNavigator() {
  const sessionExpired = useAuthStore((s) => s.authState === 'SESSION_EXPIRED');
  const [initialRoute] = React.useState<'Welcome' | 'Login'>(sessionExpired ? 'Login' : 'Welcome');
  return (
    <Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen name="VerifyEmail" component={VerifyEmailScreen} />
      <Stack.Screen name="RecoverAccount" component={RecoverAccountScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
      <Stack.Screen name="LinkAccount" component={LinkAccountScreen} />
    </Stack.Navigator>
  );
}
