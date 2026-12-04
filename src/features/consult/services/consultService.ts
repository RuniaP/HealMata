import { shouldMock } from '../../auth/utils/demoConfig';
import { consultApi } from '../api/consultApi';
import { consultApiMock } from '../api/consultApiMock';

export const consultService = shouldMock('consult') ? consultApiMock : consultApi;
