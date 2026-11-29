import type { z } from 'zod';
import { zErrorBody, type ErrorCode } from '../shared/contracts';
import { env } from './env';
import { initData } from './telegram';

export type ApiErrorCode = ErrorCode | 'NETWORK';

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH';
type Query = Record<string, string | number | undefined>;

interface RequestOptions {
  method?: Method;
  body?: unknown;
  query?: Query;
  signal?: AbortSignal;
}

function authHeaders(): Record<string, string> {
  const auth = initData();
  if (auth) return { Authorization: `tma ${auth}` };
  if (!env.devUser) return {};
  const headers: Record<string, string> = { 'X-Dev-User': env.devUser };
  if (env.devStartParam) headers['X-Dev-Start-Param'] = env.devStartParam;
  return headers;
}

function buildUrl(path: string, query?: Query): string {
  const url = new URL(env.apiUrl + path, location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }
  return url.toString();
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export async function request<S extends z.ZodType>(
  schema: S,
  path: string,
  { method = 'GET', body, query, signal }: RequestOptions = {},
): Promise<z.output<S>> {
  const sendsBody = method !== 'GET';
  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      signal,
      headers: { ...authHeaders(), ...(sendsBody ? { 'Content-Type': 'application/json' } : {}) },
      body: sendsBody ? JSON.stringify(body ?? {}) : undefined,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('NETWORK', 'Network error', 0);
  }

  const payload = await readJson(response);
  if (!response.ok) {
    const parsed = zErrorBody.safeParse(payload);
    if (parsed.success) throw new ApiError(parsed.data.error.code, parsed.data.error.message, response.status);
    throw new ApiError(response.status === 429 ? 'RATE_LIMITED' : 'INTERNAL', `HTTP ${response.status}`, response.status);
  }

  const result = schema.safeParse(payload);
  if (!result.success) {
    console.error('[api] unexpected response for', path, result.error.issues);
    throw new ApiError('INTERNAL', 'Unexpected server response', response.status);
  }
  return result.data;
}
