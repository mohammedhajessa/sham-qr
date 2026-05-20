// Thin fetch wrapper. Access token is held in memory by the auth store; this
// module exposes a getter/setter so components don't import the store here
// (avoids a circular dep between api and store).

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

let accessToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

export function apiUrl(path: string): string {
  return `${BASE_URL}${path}`;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface Options {
  method?: string;
  body?: unknown;
  credentials?: RequestCredentials;
  headers?: Record<string, string>;
}

export async function apiFetch<T>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = { ...(opts.headers || {}) };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch(apiUrl(path), {
    method: opts.method || 'GET',
    credentials: opts.credentials ?? 'include',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  if (res.status === 204) return undefined as T;

  let payload: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!res.ok) {
    if (res.status === 401) onUnauthorized?.();
    const p = (payload || {}) as { error?: string; message?: string; details?: unknown };
    throw new ApiError(
      res.status,
      p.error || 'HttpError',
      p.message || `HTTP ${res.status}`,
      p.details,
    );
  }

  return payload as T;
}

// Build an authenticated SSE URL (EventSource cannot set auth headers).
export function sseUrl(path: string): string {
  const base = apiUrl(path);
  if (!accessToken) return base;
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}access_token=${encodeURIComponent(accessToken)}`;
}
