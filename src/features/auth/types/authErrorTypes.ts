import type { ApiError } from '../../../services/apiClient';

/** Lỗi từ API Auth: code máy đọc, httpStatus, request_id, fields. Lỗi FE: NETWORK_ERROR, TIMEOUT_ERROR, UNKNOWN_ERROR. */
export type AuthApiError = ApiError;

/** Mã lỗi chung theo Backend Handoff (mục 05). Mã riêng của Auth chưa được liệt kê nên map theo HTTP status. */
export type CommonErrorCode =
  | 'AUTH_REQUIRED'
  | 'ACCESS_DENIED'
  | 'RESOURCE_NOT_FOUND'
  | 'VERSION_CONFLICT'
  | 'OPERATION_KEY_REUSED'
  | 'RESOURCE_STATE_CONFLICT'
  | 'VALIDATION_FAILED'
  | 'RATE_LIMITED';
