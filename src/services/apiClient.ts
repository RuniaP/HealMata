import { API_BASE_URL, API_COLD_START_TIMEOUT_MS, API_TIMEOUT_MS } from '../constants';
import { GROUP_BACKEND } from '../features/auth/utils/demoConfig';

// Backend thật (API_HANDOFF_FRONTEND): response thành công bọc { success: true, data, message }, lỗi là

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
  /** Thông điệp tiếng Anh do server trả (error.message). */
  serverMessage?: string;

  constructor(
    code: string,
    httpStatus?: number,
    extra?: Partial<Pick<ApiError, 'requestId' | 'fields' | 'retryAfterSeconds' | 'serverMessage'>>,
  ) {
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
  requiresAuth?: boolean;
  accessToken?: string | null;
  /** Idempotency-Key cho lệnh ghi (cũng là operation_id phía server). */
  idempotencyKey?: string;
  query?: Record<string, string | number | undefined>;
  timeoutMs?: number;
  /** Không làm mới phiên khi gặp 401 và không báo hết phiên (dùng cho đăng xuất: phiên đã hết hạn thì cũng không sao). */
  noRefresh?: boolean;
};

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Tạo khóa idempotency (UUID v4). */
export function createIdempotencyKey(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

let unauthorizedHandler: (() => void) | null = null;
// Làm mới access token bằng refresh token (backend xoay vòng refresh token).
let tokenRefresher: (() => Promise<string | null>) | null = null;
// Sau khi có response đầu tiên thì server đã "thức", các request sau dùng timeout thường.
let serverWarm = false;
// Báo trạng thái kết nối: true khi nhận được response (kể cả lỗi HTTP), false khi mất mạng (không tính timeout vì chưa rõ nguyên nhân).
let connectivityListener: ((online: boolean) => void) | null = null;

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
  const serverMessage = isRecord(body) && typeof body.message === 'string' ? body.message : undefined;
  const fields =
    isRecord(body) && isRecord(body.fields)
      ? (Object.fromEntries(Object.entries(body.fields).filter(([, v]) => typeof v === 'string')) as Record<string, string>)
      : undefined;
  const seconds = retryAfter ? Number(retryAfter) : NaN;
  return new ApiError(code, status, {
    requestId,
    fields,
    serverMessage,
    retryAfterSeconds: Number.isFinite(seconds) ? seconds : undefined,
  });
}

/** Một lần gọi mạng. */
async function execute<T>(method: Method, path: string, body: unknown, options: RequestOptions): Promise<T> {
  const { requiresAuth = false, accessToken, idempotencyKey, query } = options;
  const timeoutMs = options.timeoutMs ?? (serverWarm ? API_TIMEOUT_MS : API_COLD_START_TIMEOUT_MS);

  // X-Correlation-ID: để backend truy vết lỗi (khuyên dùng trong tài liệu backend).
  const headers: Record<string, string> = { Accept: 'application/json', 'X-Correlation-ID': createIdempotencyKey() };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  if (requiresAuth) {
    if (!accessToken) throw new ApiError('AUTH_REQUIRED', 401);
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
    serverWarm = true;
    connectivityListener?.(true);
  } catch {
    if (!timedOut) connectivityListener?.(false);
    // Không đưa lỗi gốc vào message (có thể chứa URL/headers).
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
    // Envelope thành công của backend: { success: true, data, message }.
    if (isRecord(json) && json.success === true && 'data' in json) return json.data as T;
    return json as T;
  }

  throw parseError(status, json, retryAfter);
}

// Nhiều request cùng gặp 401 chỉ làm mới phiên một lần (refresh token xoay vòng: gửi lại token cũ sẽ bị coi là bị đánh cắp).
let refreshing: Promise<string | null> | null = null;
function refreshOnce(): Promise<string | null> {
  if (!tokenRefresher) return Promise.resolve(null);
  if (!refreshing) {
    const run = tokenRefresher;
    refreshing = run()
      .catch(() => null)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

function groupRouteAllowed(method: Method, path: string): boolean {
  if (method === 'GET' && ['/auth/health', '/auth/session', '/profiles'].includes(path)) return true;
  if (method === 'DELETE' && path === '/auth/session') return true;
  if (method === 'POST' && ['/auth/sign-in/email', '/auth/session/restore', '/auth/registrations', '/auth/email-verifications', '/auth/email-verifications/confirm', '/auth/recovery', '/auth/recoveries/confirm', '/profiles'].includes(path)) return true;
  if (/^\/profiles\/[^/]+\/medication-schedules$/.test(path)) return method === 'GET' || method === 'POST';
  if (/^\/profiles\/[^/]+\/medication-schedules\/[^/]+$/.test(path)) return method === 'GET' || method === 'PATCH';
  if (method === 'GET' && /^\/profiles\/[^/]+\/(today|dose-history|dose-occurrences\/[^/]+)$/.test(path)) return true;
  if (method === 'POST' && /^\/profiles\/[^/]+\/dose-occurrences\/[^/]+\/events$/.test(path)) return true;
  if (method === 'GET' && /^\/profiles\/[^/]+\/(analysis|reports|reports\/[^/]+)$/.test(path)) return true;
  if (method === 'POST' && /^\/profiles\/[^/]+\/reports$/.test(path)) return true;
  if (method === 'POST' && /^\/profiles\/[^/]+\/check-ins(\/[^/]+\/(answers|submit))?$/.test(path)) return true;
  if (method === 'GET' && /^\/profiles\/[^/]+\/check-ins\/[^/]+$/.test(path)) return true;
  if (/^\/profiles\/[^/]+\/health-records$/.test(path)) return method === 'GET' || method === 'POST';
  if (/^\/profiles\/[^/]+\/health-records\/[^/]+$/.test(path)) return method === 'GET' || method === 'PATCH';
  return method === 'POST' && /^\/profiles\/[^/]+\/medication-schedules\/[^/]+\/stop$/.test(path);
}

async function request<T>(method: Method, path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
  if (GROUP_BACKEND && !groupRouteAllowed(method, path)) throw new ApiError('FEATURE_NOT_AVAILABLE', 501);
  try {
    return await execute<T>(method, path, body, options);
  } catch (error) {
    if (!(options.requiresAuth && !options.noRefresh && error instanceof ApiError && error.httpStatus === 401)) throw error;
    // Access token hết hạn (900 giây): làm mới rồi gửi lại ĐÚNG request đó (cùng Idempotency-Key) một lần.
    const fresh = await refreshOnce();
    if (fresh) {
      try {
        return await execute<T>(method, path, body, { ...options, accessToken: fresh });
      } catch (retryError) {
        if (!(retryError instanceof ApiError && retryError.httpStatus === 401)) throw retryError;
        unauthorizedHandler?.();
        throw retryError;
      }
    }
    unauthorizedHandler?.();
    throw error;
  }
}

// Không log URL, header, body hay token trong file này.
export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) => request<T>('GET', path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('POST', path, body, options),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>('PATCH', path, body, options),
  delete: <T>(path: string, options?: RequestOptions, body?: unknown) => request<T>('DELETE', path, body, options),
  setUnauthorizedHandler(handler: (() => void) | null) {
    unauthorizedHandler = handler;
  },
  setTokenRefresher(refresher: (() => Promise<string | null>) | null) {
    tokenRefresher = refresher;
  },
  setConnectivityListener(listener: ((online: boolean) => void) | null) {
    connectivityListener = listener;
  },
};
