import type { NavigatorScreenParams } from '@react-navigation/native';

export type SocialProvider = 'Google' | 'Facebook';

export type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
  VerifyEmail: { email: string };
  RecoverAccount: undefined;
  ResetPassword: { email: string };
  LinkAccount: { provider: SocialProvider };
};

export type MainTabParamList = {
  Today: undefined;
  Medication: undefined;
  Health: undefined;
  Family: undefined;
  Account: undefined;
};

export type AppStackParamList = {
  FirstSetup: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Notification: undefined;
  Subscription: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Auth: NavigatorScreenParams<AuthStackParamList> | undefined;
  App: NavigatorScreenParams<AppStackParamList> | undefined;
  SessionExpiredPopup: undefined;
};
