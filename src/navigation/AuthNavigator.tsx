import { Platform } from 'react-native';
import { colors } from '../theme';
import React from 'react';
import { createStackNavigator, TransitionPresets } from '@react-navigation/stack';
import type { AuthStackParamList } from '../types';
import { DeletionStatusScreen } from '../features/account/screens/deletionStatus';
import { useDeletionRequestStore } from '../features/account/stores/deletionRequestStore';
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

const Stack = createStackNavigator<AuthStackParamList>();

// Chưa đăng nhập / logout → Welcome.
export function AuthNavigator() {
  const sessionExpired = useAuthStore((s) => s.authState === 'SESSION_EXPIRED');
  // Vừa gửi yêu cầu xóa tài khoản: màn đầu tiên là màn theo dõi yêu cầu (phiên đã bị khóa).
  const justRequestedDeletion = useDeletionRequestStore.getState().justRequested;
  const [initialRoute] = React.useState<'Welcome' | 'Login' | 'DeletionStatus'>(justRequestedDeletion ? 'DeletionStatus' : sessionExpired ? 'Login' : 'Welcome');
  React.useEffect(() => {
    void useDeletionRequestStore.getState().load();
  }, []);
  return (
    <Stack.Navigator initialRouteName={initialRoute} screenOptions={{
        headerShown: false,
        ...TransitionPresets.SlideFromRightIOS,
        gestureEnabled: Platform.OS === 'ios',
        cardStyle: { backgroundColor: colors.background },
      }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen name="VerifyEmail" component={VerifyEmailScreen} />
      <Stack.Screen name="RecoverAccount" component={RecoverAccountScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
      <Stack.Screen name="LinkAccount" component={LinkAccountScreen} />
      <Stack.Screen name="DeletionStatus" component={DeletionStatusScreen} />
    </Stack.Navigator>
  );
}
