/**
 * API client gọi FastAPI backend.
 * - Tự đính kèm Authorization header nếu có JWT trong localStorage.
 * - Trả về data hoặc ném Error với message từ server.
 */
const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)
  || 'http://localhost:8008';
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
  init: RequestInit & { isForm?: boolean } = {},
): Promise<T> {
  const headers = new Headers(init.headers || {});
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!init.isForm && init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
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
  get: <T>(p: string) => request<T>(p),
  post: <T>(p: string, body: unknown) =>
    request<T>(p, { method: 'POST', body: JSON.stringify(body) }),
  postForm: <T>(p: string, form: FormData) =>
    request<T>(p, { method: 'POST', body: form, isForm: true }),
};