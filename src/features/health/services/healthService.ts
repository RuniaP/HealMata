import { shouldMock } from '../../auth/utils/demoConfig';
import { healthApi, healthApiMock } from '../api';

export const healthService = shouldMock('health') ? healthApiMock : healthApi;
