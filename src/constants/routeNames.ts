export const ROUTES = {
  // Root
  Splash: 'Splash',
  Auth: 'Auth',
  App: 'App',
  SessionExpiredPopup: 'SessionExpiredPopup',
  // Auth stack (prototype Flow 01: không có Welcome, Login là màn đầu)
  Login: 'Login',
  SignUp: 'SignUp',
  VerifyEmail: 'VerifyEmail',
  RecoverAccount: 'RecoverAccount',
  ResetPassword: 'ResetPassword',
  LinkAccount: 'LinkAccount',
  // App stack
  FirstSetup: 'FirstSetup',
  MainTabs: 'MainTabs',
  Notification: 'Notification',
  Subscription: 'Subscription',
  // Bottom tabs
  Today: 'Today',
  Medication: 'Medication',
  Health: 'Health',
  Family: 'Family',
  Account: 'Account',
} as const;
