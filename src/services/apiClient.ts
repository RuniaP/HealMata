import { API_BASE_URL, API_TIMEOUT_MS } from '../constants';

// Theo Backend Handoff (mục 05): JSON, tiền tố /v1. Response thành công là JSON thuần (không bọc {success, data}).
// Lỗi: HTTP status + envelope tối thiểu { code, request_id, fields? }.

/** Mã lỗi do FE tự sinh khi không có response từ backend. */
export const CLIENT_ERROR = {
  network: 'NETWORK_ERROR',
  timeout: 'TIMEOUT_ERROR',
  unknown: 'UNKNOWN_ERROR',
} as const;

/** Lỗi API: giữ code máy đọc, httpStatus, request_id, fields (422) và thời gian chờ thử lại (429). */
export class ApiError extends Error {
  code: string;
  httpStatus?: number;
  requestId?: string;
  fields?: Record<string, string>;
  retryAfterSeconds?: number;

  constructor(code: string, httpStatus?: number, extra?: Partial<Pick<ApiError, 'requestId' | 'fields' | 'retryAfterSeconds'>>) {
    super(code); // message = code để không lộ thông tin khác
    this.name = 'ApiError';
    this.code = code;
    this.httpStatus = httpStatus;
    Object.assign(this, extra);
  }

  /** Lỗi do FE (mạng, timeout): chưa chắc server đã nhận lệnh. */
  get isClientError() {
    return this.httpStatus === undefined;
  }
}

export type RequestOptions = {
  /** API cần phiên đăng nhập: gửi Authorization Bearer. */
  requiresAuth?: boolean;
  accessToken?: string | null;
  /** Idempotency-Key cho lệnh ghi (cũng là operation_id phía server). */
  idempotencyKey?: string;
  query?: Record<string, string | number | undefined>;
  timeoutMs?: number;
};

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Tạo khóa idempotency (UUID v4). Không dùng cho mục đích bảo mật. */
export function createIdempotencyKey(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// Gọi khi API cần phiên trả 401 (hiện SessionExpiredPopup).
let unauthorizedHandler: (() => void) | null = null;

function buildUrl(path: string, query?: RequestOptions['query']) {
  const qs = query
    ? Object.entries(query)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join('&')
    : '';
  return `${API_BASE_URL}${path}${qs ? `?${qs}` : ''}`;
}

function parseError(status: number, json: unknown, retryAfter: string | null): ApiError {
  // Chấp nhận envelope phẳng { code, request_id, fields } hoặc lồng { error: {...} }.
  const body = isRecord(json) && isRecord(json.error) ? json.error : json;
  const code = isRecord(body) && typeof body.code === 'string' ? body.code : CLIENT_ERROR.unknown;
  const requestId = isRecord(body) && typeof body.request_id === 'string' ? body.request_id : undefined;
  const fields =
    isRecord(body) && isRecord(body.fields)
      ? (Object.fromEntries(Object.entries(body.fields).filter(([, v]) => typeof v === 'string')) as Record<string, string>)
      : undefined;
  const seconds = retryAfter ? Number(retryAfter) : NaN;
  return new ApiError(code, status, { requestId, fields, retryAfterSeconds: Number.isFinite(seconds) ? seconds : undefined });
}

async function request<T>(method: Method, path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
  const { requiresAuth = false, accessToken, idempotencyKey, query, timeoutMs = API_TIMEOUT_MS } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  if (requiresAuth) {
    if (!accessToken) {
      // Chưa có phiên mà gọi API cần phiên: không gọi mạng.
      unauthorizedHandler?.();
      throw new ApiError('AUTH_REQUIRED', 401);
    }
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  let status: number;
  let ok: boolean;
  let text: string;
  let retryAfter: string | null = null;
  try {
    const response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    status = response.status;
    ok = response.ok;
    retryAfter = response.headers?.get?.('Retry-After') ?? null;
    text = await response.text();
  } catch {
    // Không đưa lỗi gốc vào message (có thể chứa URL/headers). Chỉ phân biệt timeout và lỗi mạng.
    throw new ApiError(timedOut ? CLIENT_ERROR.timeout : CLIENT_ERROR.network);
  } finally {
    clearTimeout(timer);
  }

  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (ok) {
    if (status === 204 || text === '') return undefined as T;
    if (json === null) throw new ApiError(CLIENT_ERROR.unknown, status);
    return json as T;
  }

  if (requiresAuth && status === 401) unauthorizedHandler?.();
  throw parseError(status, json, retryAfter);
}

// Không log URL, header, body hay token trong file này.
export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) => request<T>('GET', path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('POST', path, body, options),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('PATCH', path, body, options),
  delete: <T>(path: string, options?: RequestOptions) => request<T>('DELETE', path, undefined, options),
  setUnauthorizedHandler(handler: (() => void) | null) {
    unauthorizedHandler = handler;
  },
};
