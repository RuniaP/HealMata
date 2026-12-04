import { shouldMock } from '../../auth/utils/demoConfig';
import { supportApi } from '../api/supportApi';
import { supportApiMock } from '../api/supportApiMock';

export const supportService = shouldMock('support') ? supportApiMock : supportApi;
