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
} from '../features/auth';

const Stack = createNativeStackNavigator<AuthStackParamList>();

// Prototype Flow 01: không có Welcome. Login là màn đầu tiên của Auth stack.
export function AuthNavigator() {
  return (
    <Stack.Navigator initialRouteName="Login" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen name="VerifyEmail" component={VerifyEmailScreen} />
      <Stack.Screen name="RecoverAccount" component={RecoverAccountScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
      <Stack.Screen name="LinkAccount" component={LinkAccountScreen} />
    </Stack.Navigator>
  );
}
