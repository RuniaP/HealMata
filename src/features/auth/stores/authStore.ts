import { create } from 'zustand';

export type AuthStatus =
  | 'UNKNOWN'
  | 'CHECKING_SESSION'
  | 'UNAUTHENTICATED'
  | 'AUTHENTICATING'
  | 'AUTHENTICATED'
  | 'SESSION_EXPIRED';

type AuthRoute = 'Welcome' | 'Login';

type AuthStore = {
  status: AuthStatus;
  firstSetupCompleted: boolean;
  initialAuthRoute: AuthRoute; // Login sau khi session hết hạn, Welcome sau logout
  setStatus: (status: AuthStatus) => void;
  setFirstSetupCompleted: (done: boolean) => void;
  expireSession: () => void;
  logout: () => void;
};

export const useAuthStore = create<AuthStore>((set) => ({
  status: 'UNKNOWN',
  firstSetupCompleted: false,
  initialAuthRoute: 'Welcome',
  setStatus: (status) => set({ status }),
  setFirstSetupCompleted: (firstSetupCompleted) => set({ firstSetupCompleted }),
  expireSession: () => set({ status: 'SESSION_EXPIRED', initialAuthRoute: 'Login' }),
  logout: () => set({ status: 'UNAUTHENTICATED', initialAuthRoute: 'Welcome' }),
}));