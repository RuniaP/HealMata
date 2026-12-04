import { apiClient, type RequestOptions } from '../../../services/apiClient';
import { tokenStorageService } from '../../auth/services/tokenStorageService';
import type { BookingDto, BookingPolicyDto, CancelRequest, DoctorDto, HoldDto, HoldRequest, PayRequest, PayResponse, RescheduleRequest, SlotDto } from '../types';

/**
 * Chọn bác sĩ và đặt lịch. Backend CHƯA có hợp đồng này; đây là giả định (xem docs/booking-api-assumptions.md).
 * Giữ chỗ, báo giá, tạo lịch và tiền đều do server quyết định; lệnh ghi có Idempotency-Key.
 */
export type BookingApi = {
  listDoctors: (query?: string) => Promise<{ items: DoctorDto[] }>;
  getDoctor: (doctorId: string) => Promise<DoctorDto>;
  listSlots: (doctorId: string, date: string) => Promise<{ items: SlotDto[] }>;
  holdSlot: (body: HoldRequest, key: string) => Promise<HoldDto>;
  getHold: (holdId: string) => Promise<HoldDto>;
  pay: (holdId: string, body: PayRequest, key: string) => Promise<PayResponse>;
  listBookings: () => Promise<{ items: BookingDto[] }>;
  getBooking: (bookingId: string) => Promise<BookingDto>;
  checkBooking: (bookingId: string) => Promise<BookingDto>;
  requestRefund: (bookingId: string, key: string) => Promise<BookingDto>;
  /** Đổi, hủy lịch và hoàn tiền (Flow 15). */
  getPolicy: (bookingId: string) => Promise<BookingPolicyDto>;
  reschedule: (bookingId: string, body: RescheduleRequest, key: string) => Promise<BookingDto>;
  cancel: (bookingId: string, body: CancelRequest, key: string) => Promise<BookingDto>;
  checkRefund: (bookingId: string) => Promise<BookingDto>;
};

const session = async (extra: RequestOptions = {}): Promise<RequestOptions> => ({ requiresAuth: true, accessToken: await tokenStorageService.getAccessToken(), ...extra });
const id = encodeURIComponent;

export const bookingApi: BookingApi = {
  listDoctors: async (query) => apiClient.get('/doctors', await session({ query: query?.trim() ? { query: query.trim() } : undefined })),
  getDoctor: async (doctorId) => apiClient.get(`/doctors/${id(doctorId)}`, await session()),
  listSlots: async (doctorId, date) => apiClient.get(`/doctors/${id(doctorId)}/slots`, await session({ query: { date } })),
  holdSlot: async (body, key) => apiClient.post('/bookings/holds', body, await session({ idempotencyKey: key })),
  getHold: async (holdId) => apiClient.get(`/bookings/holds/${id(holdId)}`, await session()),
  pay: async (holdId, body, key) => apiClient.post(`/bookings/holds/${id(holdId)}/pay`, body, await session({ idempotencyKey: key })),
  listBookings: async () => apiClient.get('/bookings', await session()),
  getBooking: async (bookingId) => apiClient.get(`/bookings/${id(bookingId)}`, await session()),
  checkBooking: async (bookingId) => apiClient.post(`/bookings/${id(bookingId)}/check`, {}, await session()),
  requestRefund: async (bookingId, key) => apiClient.post(`/bookings/${id(bookingId)}/refund-requests`, {}, await session({ idempotencyKey: key })),
  getPolicy: async (bookingId) => apiClient.get(`/bookings/${id(bookingId)}/policy`, await session()),
  reschedule: async (bookingId, body, key) => apiClient.post(`/bookings/${id(bookingId)}/reschedule`, body, await session({ idempotencyKey: key })),
  cancel: async (bookingId, body, key) => apiClient.post(`/bookings/${id(bookingId)}/cancellations`, body, await session({ idempotencyKey: key })),
  checkRefund: async (bookingId) => apiClient.post(`/bookings/${id(bookingId)}/refund/check`, {}, await session()),
};
