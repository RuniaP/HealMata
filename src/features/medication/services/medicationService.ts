import { AUTH_USE_MOCK } from '../../auth/utils/demoConfig';
import { medicationApi, medicationApiMock } from '../api';

/** Chọn API thật hoặc giả lập theo AUTH_USE_MOCK. */
export const medicationService = AUTH_USE_MOCK ? medicationApiMock : medicationApi;
