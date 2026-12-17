import { shouldMock } from '../../auth/utils/demoConfig';
import { plusApi } from '../api/plusApi';
import { plusApiMock } from '../api/plusApiMock';

export const plusService = shouldMock('plus') ? plusApiMock : plusApi;

/** Kênh mua giả lập (prototype: "Kênh mua giả lập"). */
export const canSimulateStore = () => shouldMock('plus');
let n = 0;
export const simulatedStoreReceipt = () => `STORE-${Date.now().toString(36).toUpperCase()}${++n}`;
