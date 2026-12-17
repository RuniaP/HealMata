import type { ApiError } from '../../../services/apiClient';

/** Lỗi từ API Auth: code máy đọc, httpStatus, request_id, fields. */
export type AuthApiError = ApiError;

/** Mã lỗi chung theo Backend Handoff (mục 05). */
export type CommonErrorCode =
  | 'AUTH_REQUIRED'
  | 'ACCESS_DENIED'
  | 'RESOURCE_NOT_FOUND'
  | 'VERSION_CONFLICT'
  | 'OPERATION_KEY_REUSED'
  | 'RESOURCE_STATE_CONFLICT'
  | 'VALIDATION_FAILED'
  | 'RATE_LIMITED';
