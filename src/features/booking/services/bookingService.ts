import { shouldMock } from '../../auth/utils/demoConfig';
import { bookingApi } from '../api/bookingApi';
import { bookingApiMock } from '../api/bookingApiMock';

export const bookingService = shouldMock('booking') ? bookingApiMock : bookingApi;

/** Cổng thanh toán mô phỏng (prototype: "Cổng thanh toán được mô phỏng"). */
export const canSimulatePayment = () => shouldMock('booking');
