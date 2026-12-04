import { create } from 'zustand';

/** Micro và camera trong phiên mô phỏng (chỉ trên máy; ứng dụng không thu âm hoặc thu hình). Dùng chung giữa Kiểm tra thiết bị và Buổi tư vấn. */
type DeviceState = { mic: boolean; camera: boolean; toggleMic: () => void; toggleCamera: () => void; reset: () => void };

export const useConsultDeviceStore = create<DeviceState>((set) => ({
  mic: true,
  camera: true,
  toggleMic: () => set((s) => ({ mic: !s.mic })),
  toggleCamera: () => set((s) => ({ camera: !s.camera })),
  reset: () => set({ mic: true, camera: true }),
}));
