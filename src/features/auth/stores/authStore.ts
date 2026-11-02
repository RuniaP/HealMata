import { create } from 'zustand';
import type { AuthStatus } from '../types';

export type UserProfile = { name: string; timezone: string };

type AuthStore = {
  status: AuthStatus;
  firstSetupCompleted: boolean;
  profile: UserProfile;
  setStatus: (status: AuthStatus) => void;
  /** Đăng nhập/đăng ký thành công. firstSetupCompleted=false thì vào FirstSetup trước Home (NR-03). */
  completeAuth: (firstSetupCompleted: boolean) => void;
  setProfile: (profile: UserProfile) => void;
  setFirstSetupCompleted: (done: boolean) => void;
  expireSession: () => void;
  logout: () => void;
};

export const useAuthStore = create<AuthStore>((set) => ({
  status: 'UNKNOWN',
  firstSetupCompleted: false,
  profile: { name: '', timezone: 'Asia/Ho_Chi_Minh' },
  setStatus: (status) => set({ status }),
  completeAuth: (firstSetupCompleted) => set({ status: 'AUTHENTICATED', firstSetupCompleted }),
  setProfile: (profile) => set({ profile }),
  setFirstSetupCompleted: (firstSetupCompleted) => set({ firstSetupCompleted }),
  expireSession: () => set({ status: 'SESSION_EXPIRED' }),
  logout: () => set({ status: 'UNAUTHENTICATED' }),
}));
