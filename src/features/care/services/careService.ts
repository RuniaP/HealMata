import { shouldMock } from '../../auth/utils/demoConfig';
import { careApi } from '../api/careApi';
import { careApiMock } from '../api/careApiMock';

export const careService = shouldMock('care') ? careApiMock : careApi;
