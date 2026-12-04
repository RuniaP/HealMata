import { shouldMock } from '../../auth/utils/demoConfig';
import { plusApi } from '../api/plusApi';
import { plusApiMock } from '../api/plusApiMock';

export const plusService = shouldMock('plus') ? plusApiMock : plusApi;

/**
 * Kênh mua giả lập (prototype: "Kênh mua giả lập"). Chưa tích hợp cửa hàng ứng dụng nên chỉ mô phỏng khi chạy mock;
 * với backend thật thì cần SDK mua trong ứng dụng để lấy biên nhận (xem docs/plus-api-assumptions.md).
 */
export const canSimulateStore = () => shouldMock('plus');
let n = 0;
export const simulatedStoreReceipt = () => `STORE-${Date.now().toString(36).toUpperCase()}${++n}`;
