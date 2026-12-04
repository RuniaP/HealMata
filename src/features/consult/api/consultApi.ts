import { apiClient, type RequestOptions } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import type { ConsultDocumentDto, PacketDto, RevokePacketRequest, SessionDto, SharePacketRequest } from '../types';

/** Chuẩn bị, tham gia và tài liệu (Flow 16). Backend CHƯA có hợp đồng này; đây là giả định. Lệnh ghi có Idempotency-Key. */
export type ConsultApi = {
  getPacket: (bookingId: string) => Promise<PacketDto>;
  sharePacket: (bookingId: string, body: SharePacketRequest, key: string) => Promise<PacketDto>;
  revokePacket: (bookingId: string, body: RevokePacketRequest, key: string) => Promise<PacketDto>;
  getSession: (bookingId: string) => Promise<SessionDto>;
  joinSession: (bookingId: string, key: string) => Promise<SessionDto>;
  reconnectSession: (bookingId: string) => Promise<SessionDto>;
  leaveSession: (bookingId: string, key: string) => Promise<SessionDto>;
  getDocument: (bookingId: string) => Promise<ConsultDocumentDto>;
};

const session = async (extra: RequestOptions = {}): Promise<RequestOptions> => ({ requiresAuth: true, accessToken: await tokenStorageService.getAccessToken(), ...extra });
const id = encodeURIComponent;

export const consultApi: ConsultApi = {
  getPacket: async (b) => apiClient.get(`/bookings/${id(b)}/packet`, await session()),
  sharePacket: async (b, body, key) => apiClient.post(`/bookings/${id(b)}/packet/shares`, body, await session({ idempotencyKey: key })),
  revokePacket: async (b, body, key) => apiClient.post(`/bookings/${id(b)}/packet/revocations`, body, await session({ idempotencyKey: key })),
  getSession: async (b) => apiClient.get(`/bookings/${id(b)}/session`, await session()),
  joinSession: async (b, key) => apiClient.post(`/bookings/${id(b)}/session/join`, {}, await session({ idempotencyKey: key })),
  reconnectSession: async (b) => apiClient.post(`/bookings/${id(b)}/session/reconnect`, {}, await session()),
  leaveSession: async (b, key) => apiClient.post(`/bookings/${id(b)}/session/leave`, {}, await session({ idempotencyKey: key })),
  getDocument: async (b) => apiClient.get(`/bookings/${id(b)}/document`, await session()),
};
