import type { ApiErrorBody } from '../types/api.ts';
import { ApiError } from './apiError.ts';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null || !('error' in value)) return false;
  const { error } = value;
  return typeof error === 'object' && error !== null && 'code' in error && 'message' in error;
}

/** Thin typed wrapper around fetch; the single place for HTTP calls. */
export async function apiRequest<TResponse>(path: string, init?: RequestInit): Promise<TResponse> {
  const headers = new Headers(init?.headers);
  headers.set('Content-Type', 'application/json');
  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    if (isApiErrorBody(body)) {
      throw new ApiError(response.status, body.error.code, body.error.message);
    }
    throw new ApiError(response.status, 'UNKNOWN', `Request to ${path} failed with status ${String(response.status)}`);
  }

  return (await response.json()) as TResponse;
}
