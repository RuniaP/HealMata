import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../types';
import {
  WelcomeScreen, LoginScreen, SignUpScreen,
  ForgotPasswordScreen, VerifyResetCodeScreen, ResetPasswordScreen,
  useAuthStore,
} from '../features/auth';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthNavigator() {
  const initialAuthRoute = useAuthStore((s) => s.initialAuthRoute);
  return (
    <Stack.Navigator initialRouteName={initialAuthRoute} screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="VerifyResetCode" component={VerifyResetCodeScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
    </Stack.Navigator>
  );
}