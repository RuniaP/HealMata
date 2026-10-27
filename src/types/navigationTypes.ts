import type { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  VerifyResetCode: { resetRequestId: string };
  ResetPassword: { resetToken: string };
};

export type AppStackParamList = {
  FirstSetup: undefined;
  Home: undefined;
  Medication: undefined;
  Family: undefined;
  Notification: undefined;
  Subscription: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Auth: NavigatorScreenParams<AuthStackParamList>;
  App: NavigatorScreenParams<AppStackParamList>;
  SessionExpiredPopup: undefined;
};