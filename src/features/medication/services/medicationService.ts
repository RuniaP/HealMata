import { GROUP_BACKEND, shouldMock } from '../../auth/utils/demoConfig';
import { medicationApi, medicationApiMock, scheduleApi, type MedicationApi } from '../api';
import { groupDoseApi } from '../api/groupDoseApi';

export const medicationService: MedicationApi = shouldMock('schedules')
  ? medicationApiMock
  : {
      ...(GROUP_BACKEND ? { ...medicationApi, ...groupDoseApi } : shouldMock('doses') ? medicationApiMock : medicationApi),
      ...scheduleApi,
    };
