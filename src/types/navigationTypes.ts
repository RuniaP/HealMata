import type { NavigatorScreenParams } from '@react-navigation/native';

import type { MedicationDraft } from '../features/medication/types';

export type SocialProvider = 'Google' | 'Facebook';

export type AuthStackParamList = {
  Welcome: undefined;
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
  Help: undefined;
  DataAccount: undefined;
  /** Có scheduleId là sửa lịch thuốc. */
  MedicationForm: { scheduleId?: string };
  MedicationReview: { mode: 'create' | 'edit'; scheduleId?: string; version?: number; draft: MedicationDraft };
  MedicationDetail: { scheduleId: string };
  DoseDetail: { occurrenceId: string };
  DoseHistory: undefined;
  ProfileSelect: undefined;
  ProfileCreate: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Auth: NavigatorScreenParams<AuthStackParamList> | undefined;
  App: NavigatorScreenParams<AppStackParamList> | undefined;
  SessionExpiredPopup: undefined;
};
