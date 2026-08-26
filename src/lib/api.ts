/**
 * API client gọi FastAPI backend.
 * - Tự đính kèm Authorization header nếu có JWT trong localStorage.
 * - Trả về data hoặc ném Error với message từ server.
 */
const _DEV = import.meta.env.MODE === 'development';
// Dev: gọi trực tiếp localhost:8008 (backend router không có prefix).
// Prod: dùng relative path '/api' (nginx rewrite /api/* → backend). Không dùng origin để tránh double prefix.
const API_BASE = _DEV ? 'http://localhost:8008' : '';
const TOKEN_KEY = 'cl_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  init: RequestInit & { isForm?: boolean; headers?: Record<string, string> } = {},
): Promise<T> {
  const headers = new Headers(init.headers || {});
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!init.isForm && init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const urlPath = _DEV ? path : `/api${path.startsWith('/api/') ? path.slice(4) : path}`;
  const res = await fetch(`${API_BASE}${urlPath}`, { ...init, headers });
  const text = await res.text();
  const data = text ? safeJson(text) : null;
  if (!res.ok) {
    const err = data as { detail?: string; error?: string } | null;
    const message = (err && (err.detail || err.error)) || res.statusText;
    throw new ApiError(String(message), res.status);
  }
  return data as T;
}

function safeJson(s: string): unknown {
  try { return JSON.parse(s); } catch { return null; }
}

export const api = {
  get: <T>(p: string, init?: { headers?: Record<string, string> }) => request<T>(p, init),
  post: <T>(p: string, body: unknown, init?: { headers?: Record<string, string> }) =>
    request<T>(p, { ...(init || {}), method: 'POST', body: JSON.stringify(body) }),
  postForm: <T>(p: string, form: FormData, init?: { headers?: Record<string, string> }) =>
    request<T>(p, { ...(init || {}), method: 'POST', body: form, isForm: true }),
  patch: <T>(p: string, body: unknown, init?: { headers?: Record<string, string> }) =>
    request<T>(p, { ...(init || {}), method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(p: string, init?: { headers?: Record<string, string> }) =>
    request<T>(p, { ...(init || {}), method: 'DELETE' }),
};