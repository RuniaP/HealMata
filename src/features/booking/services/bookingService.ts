import { shouldMock } from '../../auth/utils/demoConfig';
import { bookingApi } from '../api/bookingApi';
import { bookingApiMock } from '../api/bookingApiMock';

export const bookingService = shouldMock('booking') ? bookingApiMock : bookingApi;

/** Cổng thanh toán mô phỏng (prototype: "Cổng thanh toán được mô phỏng"). Chưa tích hợp cổng thật; chỉ hiện nút mô phỏng khi chạy mock. */
export const canSimulatePayment = () => shouldMock('booking');
