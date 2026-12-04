import { shouldMock } from '../../auth/utils/demoConfig';
import { accountApi } from '../api/accountApi';
import { accountApiMock } from '../api/accountApiMock';

export const accountService = shouldMock('account') ? accountApiMock : accountApi;
